-- AM Network — matching part 7 on amnetwork.io/supabase/ ("5b", 1 Dec 2026): one open request per person.
-- Run in Supabase → SQL Editor AFTER matching.sql, matching-2.sql, matching-3.sql and matching-4.sql.
-- Additive and safe to re-run; it deletes no data.
--
--  • Every request stores a normalised e-mail and phone (email_norm, phone_norm, indexed):
--      e-mail: lower case, trimmed; for gmail.com / googlemail.com the dots and "+tag" of the
--      part before @ are dropped (a.b.c+x@gmail.com = abc@gmail.com);
--      phone: digits only, country code kept, a leading international "00" dropped; fewer than
--      7 digits = no phone.
--  • intake_request (the public /apply/ form, via the backend) does not create a second request
--    while the same person has an open one: same e-mail OR same phone, created in the last 180
--    days, not rejected, not paid, no giver confirmed as "helped" (deleted requests are gone).
--    It answers error = 'duplicate_contact' with that request's AMN-… number only — never any
--    data of that request. The attempt is counted on the existing request (repeat_attempts) and
--    written to its history, so the admin sees it.
--  • A daily ceiling for the public form (amn_settings.intake_daily_cap, default 200) so a bot
--    flood cannot fill the database. intake_request then answers error = 'daily_cap'.
--  • Requests typed in the cabinet by a signed-up applicant follow the same one-request rule, and
--    a signed-up non-admin can add at most 3 requests a day (verifiers bringing families: 20).
--  • The duplicate-story check (story_hash / dup_of) from part 2 stays as it is.

-- ── normalisers ──
create or replace function public.amn_email_norm(e text) returns text
language plpgsql immutable as $$
declare v text := lower(btrim(coalesce(e, ''))); loc text; dom text;
begin
  if v !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then return null; end if;
  loc := split_part(v, '@', 1); dom := split_part(v, '@', 2);
  if dom in ('gmail.com', 'googlemail.com') then
    loc := replace(split_part(loc, '+', 1), '.', ''); dom := 'gmail.com';
  end if;
  if loc = '' then return null; end if;
  return left(loc || '@' || dom, 160);
end $$;

create or replace function public.amn_phone_norm(p text) returns text
language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  if left(d, 2) = '00' then d := substr(d, 3); end if;   -- 00992… = +992…
  if char_length(d) < 7 then return null; end if;
  return left(d, 20);
end $$;

-- ── columns, backfill, indexes ──
alter table public.applications add column if not exists email_norm text;
alter table public.applications add column if not exists phone_norm text;
alter table public.applications add column if not exists repeat_attempts int not null default 0;

-- Backfill without touching updated_at (amn_app_before would set it to now() on every row).
alter table public.applications disable trigger amn_app_before;
update public.applications
   set email_norm = public.amn_email_norm(email), phone_norm = public.amn_phone_norm(phone)
 where email_norm is distinct from public.amn_email_norm(email)
    or phone_norm is distinct from public.amn_phone_norm(phone);
alter table public.applications enable trigger amn_app_before;

create index if not exists applications_email_norm_idx on public.applications (email_norm) where email_norm is not null;
create index if not exists applications_phone_norm_idx on public.applications (phone_norm) where phone_norm is not null;

-- The open request of this person, if any (its reference only).
create or replace function public.amn_open_ref(p_email text, p_phone text, p_not uuid default null) returns text
language sql stable security definer set search_path = public as $$
  select a.ref from public.applications a
   where ((p_email is not null and a.email_norm = p_email) or (p_phone is not null and a.phone_norm = p_phone))
     and a.status not in ('rejected', 'paid')
     and a.created_at > now() - interval '180 days'
     and (p_not is null or a.id <> p_not)
     and not exists (select 1 from public.offers o where o.application_id = a.id and o.status = 'helped')
   order by a.created_at desc
   limit 1
$$;
revoke all on function public.amn_open_ref(text, text, uuid) from public, anon, authenticated;

-- Normalised values are always computed here (a client cannot write its own), and requests typed
-- in the cabinet follow the same one-request rule plus a daily limit per account.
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
  select count(*) into n from public.applications a
   where a.created_by = auth.uid() and a.created_at > now() - interval '1 day';
  if n >= (case when role_ = 'verifier' then 20 else 3 end) then
    raise exception 'too many requests today';
  end if;
  if coalesce(role_, 'applicant') = 'applicant' then
    perform pg_advisory_xact_lock(717171);
    r := public.amn_open_ref(new.email_norm, new.phone_norm);
    if r is not null then raise exception 'duplicate_contact %', r; end if;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_norm() from public, anon, authenticated;
drop trigger if exists amn_app_norm on public.applications;
create trigger amn_app_norm before insert or update on public.applications
  for each row execute function public.amn_app_norm();

-- ── intake v5: one open request per person + daily ceiling ──
-- The return type gains `error`, so the old function is dropped first (grants are set again below).
drop function if exists public.intake_request(text, jsonb);
create function public.intake_request(p_secret text, p jsonb)
returns table (id uuid, ref text, error text)
language plpgsql security definer set search_path = public as $$
declare r public.applications; h text; d text; l text; ph text; ch text; en text; pn text;
        old_ref text; old_id uuid; cap int; n int;
begin
  perform public.amn_svc(p_secret);
  perform pg_advisory_xact_lock(717171);     -- one intake at a time: no race between two equal forms

  cap := coalesce((select nullif(regexp_replace(s.value, '[^0-9]', '', 'g'), '')::int
                     from public.amn_settings s where s.key = 'intake_daily_cap'), 200);
  select count(*) into n from public.applications a where a.source = 'web' and a.created_at > now() - interval '1 day';
  if n >= cap then
    return query select null::uuid, null::text, 'daily_cap'::text; return;
  end if;

  ph := nullif(left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  if ph is not null and char_length(regexp_replace(ph, '\D', '', 'g')) < 7 then ph := null; end if;
  en := public.amn_email_norm(p->>'email');
  pn := public.amn_phone_norm(ph);
  old_ref := public.amn_open_ref(en, pn);
  if old_ref is not null then
    update public.applications a set repeat_attempts = a.repeat_attempts + 1 where a.ref = old_ref
      returning a.id into old_id;
    perform public.amn_log(old_id, 'repeat_attempt', 'applicant');
    return query select null::uuid, old_ref, 'duplicate_contact'::text; return;
  end if;

  h := md5(lower(regexp_replace(coalesce(p->>'story', ''), '[^[:alnum:]]+', '', 'g')));
  select a.ref into d from public.applications a where a.story_hash = h order by a.created_at limit 1;
  ch := case when p->>'channel' in ('whatsapp','telegram','email') then p->>'channel' end;
  insert into public.applications (full_name, email, phone, contact_channel, region, country, household_size, dependents,
      monthly_income, monthly_expenses, currency, categories, needs, months_in_need, situation,
      show_first_name, lang, consent, source, contact_consent, story_hash, dup_of)
  values (left(coalesce(nullif(trim(p->>'name'), ''), 'Anonymous'), 120),
          nullif(left(trim(p->>'email'), 160), ''), ph, ch,
          left(coalesce(nullif(trim(p->>'city'), ''), '—'), 80),
          nullif(upper(p->>'country'), ''),
          nullif(p->>'members', '')::int, nullif(p->>'children', '')::int,
          nullif(p->>'income', '')::numeric, nullif(p->>'expenses', '')::numeric,
          coalesce(nullif(upper(p->>'currency'), ''), 'USD'),
          coalesce(array(select x from jsonb_array_elements_text(p->'categories') x limit 15), '{}'),
          coalesce(array(select x from jsonb_array_elements_text(p->'needs') x limit 12), '{}'),
          nullif(p->>'months', '')::int,
          left(p->>'story', 3000),
          coalesce((p->>'show_first_name')::boolean, false),
          nullif(p->>'lang', ''), true, 'web',
          coalesce((p->>'contact_consent')::boolean, false), h, d)
  returning * into r;
  l := coalesce(r.lang, 'en');
  if r.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform public.amn_mail(array[r.email], replace(public.amn_t(l, 'got_s'), '{ref}', r.ref),
                            replace(public.amn_t(l, 'got_b'), '{ref}', r.ref));
  end if;
  return query select r.id, r.ref, null::text;
end $$;
revoke execute on function public.intake_request(text, jsonb) from public, authenticated;
grant  execute on function public.intake_request(text, jsonb) to anon;   -- the secret is the lock
