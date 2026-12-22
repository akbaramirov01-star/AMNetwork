-- AM Network — part 12 on amnetwork.io/supabase/ (22 Dec 2026): security fixes.
-- Run in Supabase → SQL Editor AFTER matching-9.sql (part 11). Safe to re-run. No request is deleted.
--
--  1) A signed-in person who writes to the table directly (not through the page) can no longer choose
--     the reference number, the id, the date, the translation, the admin-only answers or somebody
--     else's e-mail. Before this, one account could take the next hundreds of AMN numbers and stop the
--     public form, or get around the limit of 3 requests a day by back-dating them.
--  2) A reference number can only look like AMN-2026-0123 (defence against script in that field).
--  3) "You already have an open request" in the cabinet no longer shows the full number: whoever types
--     somebody else's phone must not learn it (the public form already hides it).
--  4) An approved giver cannot rename themselves afterwards ("Small Fund" → a famous charity): the
--     applicant sees that name in the chat. Name changes go through the admin.
--  5) Masking also covers phone numbers in Arabic/Persian digits, links and @usernames, so contacts
--     typed into a story reach neither givers nor the AI.
--  6) "Same network / device" marks from before 22 Dec 2026 are removed: the server was comparing the
--     addresses of a proxy (Cloudflare), not of people, so those warnings meant nothing.

-- ── 1) + 3) direct writes ──
create or replace function public.amn_app_a_lock() returns trigger
language plpgsql security definer set search_path = public as $$
declare own text;
begin
  -- our backend (shared secret), the admin, and the SQL Editor keep full control
  if coalesce(current_setting('amn.svc', true), '') = '1' or auth.uid() is null or public.is_admin() then return new; end if;
  new.id := gen_random_uuid();
  new.ref := 'AMN-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.app_ref_seq')::text, 4, '0');
  new.created_at := now(); new.updated_at := now();
  new.story_tr := '{}'::jsonb; new.answers := null; new.story_hash := null;
  select lower(p.email) into own from public.profiles p where p.id = auth.uid();
  if lower(btrim(coalesce(new.email, ''))) is distinct from own then new.email := null; end if;
  return new;
end $$;
revoke all on function public.amn_app_a_lock() from public, anon, authenticated;
drop trigger if exists amn_app_a_lock on public.applications;
create trigger amn_app_a_lock before insert on public.applications      -- first by name: before the other checks
  for each row execute function public.amn_app_a_lock();

create or replace function public.amn_app_norm() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text; n int; role_ text;
begin
  new.email_norm := public.amn_email_norm(new.email);
  new.phone_norm := public.amn_phone_norm(new.phone);
  if tg_op = 'UPDATE' then
    new.repeat_attempts := case when coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin()
                                then new.repeat_attempts else old.repeat_attempts end;
    return new;
  end if;
  if coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin() or auth.uid() is null then
    return new;
  end if;
  new.repeat_attempts := 0;
  select p.role into role_ from public.profiles p where p.id = auth.uid();
  perform pg_advisory_xact_lock(717171);      -- before counting: parallel inserts cannot slip past the limit
  select count(*) into n from public.applications a
   where a.created_by = auth.uid() and a.created_at > now() - interval '1 day';
  if n >= (case when role_ = 'verifier' then 20 else 3 end) then
    raise exception 'too many requests today';
  end if;
  if coalesce(role_, 'applicant') = 'applicant' then
    r := public.amn_open_ref(new.email_norm, new.phone_norm);
    if r is not null then
      raise exception 'duplicate_contact %', case when exists (select 1 from public.applications a
        where a.ref = r and a.created_by = auth.uid()) then r else left(r, 9) || '••' || right(r, 2) end;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_norm() from public, anon, authenticated;

-- ── 2) the shape of a reference ──
alter table public.applications drop constraint if exists applications_ref_shape;
alter table public.applications add  constraint applications_ref_shape check (ref ~ '^AMN-\d{4}-\d{4,8}$') not valid;

-- ── 4) a giver's name is fixed once approved ──
create or replace function public.amn_profile_lock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and old.giver_approved and new.giver_approved and not public.is_admin()
     and (new.org_name is distinct from old.org_name or new.full_name is distinct from old.full_name) then
    raise exception 'giver_name_locked';
  end if;
  return new;
end $$;
revoke all on function public.amn_profile_lock() from public, anon, authenticated;
drop trigger if exists amn_profile_lock on public.profiles;
create trigger amn_profile_lock before update on public.profiles
  for each row execute function public.amn_profile_lock();

-- ── 5) masking ──
create or replace function public.amn_mask(t text) returns text
language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(t, ''),
         '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[…]', 'g'),
         '(https?://|www\.|t\.me/|wa\.me/|instagram\.com/|facebook\.com/|fb\.com/|tiktok\.com/)\S+', '[…]', 'gi'),
         '(^|[^A-Za-z0-9_])@[A-Za-z0-9_.]{4,}', '\1[…]', 'g'),
         '[+＋]?[0-9٠-٩۰-۹][0-9٠-٩۰-۹ ()\-]{6,}[0-9٠-٩۰-۹]', '[…]', 'g')
$$;

-- ── 6) meaningless network marks ──
delete from public.amn_app_origin where created_at < timestamptz '2026-12-22 04:00+00';

select 'part 12 ok' as result;
