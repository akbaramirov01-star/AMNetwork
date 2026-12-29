-- AM Network — part 13 on amnetwork.io/supabase/ (30 Dec 2026): the public page "Help one family".
-- Run in Supabase → SQL Editor AFTER matching-10.sql (part 12). Safe to re-run. No request is deleted.
--
--  * A person may allow (separate tick, never ticked beforehand) that a short text about them is shown on
--    amnetwork.io/family/ without name, photo, contacts or town. They can take it back at any time on /status/.
--  * Nothing appears by itself: the admin reads the short text, corrects it and switches the request on.
--  * The page never gets the story itself, the town, the income, the reference number or any contact.
--  * A visitor who wants to help signs up; the wish is kept, and once the admin approves the giver it becomes
--    an ordinary "I want to help" offer. Contacts are still shared only by the admin, as before.

alter table public.applications add column if not exists public_consent boolean not null default false;
alter table public.applications add column if not exists public_consent_at timestamptz;
alter table public.applications add column if not exists public_on   boolean not null default false;
alter table public.applications add column if not exists public_at   timestamptz;
alter table public.applications add column if not exists public_code text;
alter table public.applications add column if not exists public_text jsonb not null default '{}';
create unique index if not exists applications_public_code_uq on public.applications (public_code) where public_code is not null;

-- ── 1) who may touch these columns, and when a request leaves the page by itself ──
create or replace function public.amn_app_zz_public() returns trigger
language plpgsql security definer set search_path = public as $$
declare trusted boolean := coalesce(current_setting('amn.svc', true), '') = '1' or auth.uid() is null or public.is_admin();
begin
  if tg_op = 'INSERT' then
    if not trusted then
      new.public_consent := false; new.public_consent_at := null; new.public_on := false; new.public_at := null;
      new.public_code := null; new.public_text := '{}'::jsonb;
    end if;
  elsif not trusted then
    new.public_consent := old.public_consent; new.public_consent_at := old.public_consent_at; new.public_on := old.public_on;
    new.public_at := old.public_at; new.public_code := old.public_code; new.public_text := old.public_text;
  end if;
  if new.public_on and (not new.public_consent or not new.listed or new.status in ('rejected', 'paid')) then
    new.public_on := false;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_zz_public() from public, anon, authenticated;
drop trigger if exists amn_app_zz_public on public.applications;
create trigger amn_app_zz_public before insert or update on public.applications    -- last by name: after the other rules
  for each row execute function public.amn_app_zz_public();

-- ── 2) the person's own yes or no ──
-- from the form: our backend calls it right after the request is saved
create or replace function public.set_public_consent(p_secret text, p_id uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.amn_svc(p_secret);
  update public.applications a set public_consent = coalesce(p_on, false),
         public_consent_at = case when coalesce(p_on, false) then now() end
   where a.id = p_id;
  if found and coalesce(p_on, false) then perform public.amn_log(p_id, 'public_consent', 'applicant'); end if;
end $$;
revoke execute on function public.set_public_consent(text, uuid, boolean) from public, authenticated;
grant  execute on function public.set_public_consent(text, uuid, boolean) to anon;   -- the secret is the lock

-- from /status/: same proof as the status itself (number + e-mail or phone), same limit of tries.
-- p_on null only asks. Returns 'on', 'off', 'closed', 'not_found' or 'rate_limited'.
create or replace function public.request_public(p_secret text, p_ref text, p_contact text, p_on boolean default null) returns text
language plpgsql security definer set search_path = public as $$
declare s text; a public.applications;
begin
  s := public.request_status(p_secret, p_ref, p_contact);
  if s in ('not_found', 'rate_limited') then return s; end if;
  select * into a from public.applications x where x.ref = upper(btrim(p_ref)) for update;
  if a.status in ('rejected', 'paid') and coalesce(p_on, true) then return 'closed'; end if;
  if p_on is not null and p_on is distinct from a.public_consent then
    update public.applications x set public_consent = p_on, public_consent_at = case when p_on then now() end where x.id = a.id;
    perform public.amn_log(a.id, case when p_on then 'public_consent' else 'public_withdrawn' end, 'applicant');
    a.public_consent := p_on;
  end if;
  return case when a.public_consent then 'on' else 'off' end;
end $$;
revoke execute on function public.request_public(text, text, text, boolean) from public, authenticated;
grant  execute on function public.request_public(text, text, text, boolean) to anon;   -- the secret is the lock

-- ── 3) the admin switches a request on or off ──
create or replace function public.admin_public(p_id uuid, p_on boolean, p_text jsonb default null) returns text
language plpgsql security definer set search_path = public as $$
declare a public.applications; tx jsonb := '{}'::jsonb; k text; v text; c text; i int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select * into a from public.applications x where x.id = p_id for update;
  if not found then raise exception 'not found'; end if;
  if not coalesce(p_on, false) then
    update public.applications x set public_on = false where x.id = p_id;
    if a.public_on then perform public.amn_log(p_id, 'public_off', 'admin'); end if;
    return 'off';
  end if;
  if not a.public_consent then return 'no_consent'; end if;
  if not a.listed or a.status in ('rejected', 'paid') then return 'not_listed'; end if;
  for k, v in select key, value from jsonb_each_text(coalesce(p_text, a.public_text)) loop
    if k !~ '^[a-z]{2}$' then continue; end if;
    v := btrim(public.amn_mask(left(v, 700)));
    if char_length(v) >= 20 then tx := tx || jsonb_build_object(k, v); end if;
  end loop;
  if not (tx ? 'en') then return 'no_text'; end if;
  -- the English text changed: older translations no longer belong to it
  if (tx ->> 'en') is distinct from (a.public_text ->> 'en') then
    tx := jsonb_strip_nulls(jsonb_build_object('en', tx ->> 'en', 'ru', tx ->> 'ru'));
  else
    tx := a.public_text || tx;
  end if;
  c := a.public_code;
  for i in 1..20 loop
    exit when c is not null;
    c := upper(substr(translate(md5(gen_random_uuid()::text), '01', 'xy'), 1, 6));
    if exists (select 1 from public.applications x where x.public_code = c) then c := null; end if;
  end loop;
  update public.applications x set public_on = true, public_text = tx, public_code = c,
         public_at = case when a.public_on then a.public_at else now() end where x.id = p_id;
  if not a.public_on then perform public.amn_log(p_id, 'public_on', 'admin'); end if;
  return 'on';
end $$;
revoke execute on function public.admin_public(uuid, boolean, jsonb) from public, anon;
grant  execute on function public.admin_public(uuid, boolean, jsonb) to authenticated;

-- translations of the short text, made once by our backend
create or replace function public.public_text_source(p_secret text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications; n int;
begin
  perform public.amn_svc(p_secret);
  select * into a from public.applications x where x.id = p_id;
  if not found or not a.public_on then raise exception 'not found'; end if;
  select count(*) into n from public.amn_ai_log where kind = 'translate' and at > now() - interval '1 day';
  if n >= coalesce((select nullif(regexp_replace(value, '[^0-9]', '', 'g'), '')::int
                      from public.amn_settings where key = 'translate_daily_cap'), 100) then
    raise exception 'daily cap reached';
  end if;
  insert into public.amn_ai_log(kind) values ('translate');
  return a.public_text;
end $$;
create or replace function public.save_public_text(p_secret text, p_id uuid, p_en text, p_text jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare k text; v text; tx jsonb := '{}'::jsonb;
begin
  perform public.amn_svc(p_secret);
  for k, v in select key, value from jsonb_each_text(p_text) loop
    if k ~ '^[a-z]{2}$' and k <> 'en' and char_length(btrim(v)) >= 5 then
      tx := tx || jsonb_build_object(k, left(public.amn_mask(btrim(v)), 1200));
    end if;
  end loop;
  -- what the admin wrote wins; nothing is saved if the English text was changed meanwhile
  update public.applications x set public_text = tx || x.public_text where x.id = p_id and x.public_text ->> 'en' = p_en;
end $$;
revoke execute on function public.public_text_source(text, uuid), public.save_public_text(text, uuid, text, jsonb) from public, authenticated;
grant  execute on function public.public_text_source(text, uuid), public.save_public_text(text, uuid, text, jsonb) to anon;

-- ── 4) a visitor's wish to help, before the admin has approved them as a giver ──
create table if not exists public.public_interest (
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  message        text check (char_length(message) <= 1000),
  created_at     timestamptz not null default now(),
  primary key (application_id, user_id)
);
alter table public.public_interest enable row level security;      -- no policies: only the functions below
revoke all on public.public_interest from anon, authenticated;

create or replace function public.want_to_help(p_code text, p_message text default null) returns text
language plpgsql security definer set search_path = public as $$
declare a public.applications; n int;
begin
  if auth.uid() is null then raise exception 'sign in'; end if;
  select * into a from public.applications x
   where x.public_code = upper(btrim(coalesce(p_code, ''))) and x.public_on and x.listed and x.status not in ('rejected', 'paid');
  if not found then return 'gone'; end if;
  if a.created_by = auth.uid() then return 'own'; end if;
  if public.is_giver() then
    insert into public.offers (application_id, giver_id, message) values (a.id, auth.uid(), left(p_message, 1000))
    on conflict (application_id, giver_id) do nothing;
    return 'offered';
  end if;
  perform pg_advisory_xact_lock(hashtext('interest:' || auth.uid()::text));
  select count(*) into n from public.public_interest i where i.user_id = auth.uid() and i.application_id <> a.id;
  if n >= 5 then return 'too_many'; end if;
  insert into public.public_interest (application_id, user_id, message) values (a.id, auth.uid(), left(p_message, 1000))
  on conflict (application_id, user_id) do update set message = coalesce(excluded.message, public_interest.message);
  return 'waiting';
end $$;
revoke execute on function public.want_to_help(text, text) from public, anon;
grant  execute on function public.want_to_help(text, text) to authenticated;

create or replace function public.my_interest() returns table (code text, country text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.public_code, a.country, i.created_at from public.public_interest i
    join public.applications a on a.id = i.application_id where i.user_id = auth.uid() order by i.created_at desc
$$;
revoke execute on function public.my_interest() from public, anon;
grant  execute on function public.my_interest() to authenticated;

create or replace function public.list_interest()
returns table (application_id uuid, ref text, code text, user_id uuid, email text, full_name text, org_name text, message text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query select a.id, a.ref, a.public_code, p.id, p.email, p.full_name, p.org_name, i.message, i.created_at
                 from public.public_interest i join public.applications a on a.id = i.application_id
                 join public.profiles p on p.id = i.user_id order by i.created_at;
end $$;
revoke execute on function public.list_interest() from public, anon;
grant  execute on function public.list_interest() to authenticated;

-- approving the giver turns the wishes into ordinary offers (set_giver as in matching.sql + this step)
create or replace function public.set_giver(target uuid, approved boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.profiles set giver_approved = approved,
         role = case when approved and role = 'applicant' then 'donor' else role end
   where id = target;
  if approved then
    insert into public.offers (application_id, giver_id, message)
    select i.application_id, i.user_id, i.message from public.public_interest i
      join public.applications a on a.id = i.application_id
     where i.user_id = target and a.listed and a.status not in ('rejected', 'paid')
    on conflict (application_id, giver_id) do nothing;
    delete from public.public_interest i where i.user_id = target;
  end if;
end $$;
revoke execute on function public.set_giver(uuid, boolean) from public, anon;
grant  execute on function public.set_giver(uuid, boolean) to authenticated;

-- ── 5) what everybody can read ──
create or replace function public.public_requests()
returns table (code text, country text, household_size int, dependents int, needs text[], months_in_need int,
               category text, zakat_fit text, sadaqah_ok text, need_level text, body jsonb, on_behalf boolean,
               wishes int, since date)
language sql stable security definer set search_path = public as $$
  select a.public_code, a.country, a.household_size, a.dependents, a.needs, a.months_in_need,
         a.ai_review ->> 'category', a.ai_review ->> 'zakat_fit', a.ai_review ->> 'sadaqah_ok', a.ai_review ->> 'need_level',
         a.public_text, a.on_behalf, w.n, a.public_at::date
    from public.applications a
    cross join lateral (select ((select count(*) from public.offers o where o.application_id = a.id)
                              + (select count(*) from public.public_interest i where i.application_id = a.id))::int as n) w
   where a.public_on and a.public_consent and a.listed and a.status not in ('rejected', 'paid')
     and not exists (select 1 from public.offers o where o.application_id = a.id and o.status in ('connected', 'helped'))
   order by w.n, a.public_at desc limit 24
$$;
revoke execute on function public.public_requests() from public;
grant  execute on function public.public_requests() to anon, authenticated;

select 'part 13 ok' as result;
