-- AM Network — matching part 9 on amnetwork.io/supabase/ (7 Dec 2026): three checks against fraud.
-- Run in Supabase → SQL Editor AFTER matching.sql, matching-2.sql, matching-3.sql, matching-4.sql,
-- matching-5.sql (part 7) and matching-6.sql (part 8) — or after repair-2026-12.sql.
-- Additive and safe to re-run; it deletes no requests.
--
--  1) E-mail confirmation code. Our backend (/requests/code) creates a 6-digit code and e-mails it.
--     The database keeps only a salted SHA-256 of it (never the code, never the e-mail itself —
--     only a hash of the normalised e-mail), valid 15 minutes, at most 5 wrong tries per code,
--     at most 3 codes per e-mail in 15 minutes and 10 a day, 5 / 20 per network. Rows older than
--     2 days are deleted. When the backend has EMAIL_VERIFY_ENABLED=1, intake_request requires a
--     valid code for a request that gives an e-mail, and uses the code up when the request is saved.
--  2) Very similar stories. Besides the identical-text check of part 2 (story_hash / dup_of),
--     a new request is compared (pg_trgm trigram similarity, masked text) with requests of the last
--     180 days; from 60 % (amn_settings 'similar_threshold', default 0.6) the closest one is stored
--     in similar_to / similar_pct and written to the history. The admin sees "⚠ very similar to
--     AMN-… (87 %)"; givers only see a neutral warning (no other request's details); the AI review
--     is told the percentage and adds a red flag.
--  3) Same network / device. The backend sends a salted hash of the sender's IP address and of
--     IP + browser (never the raw IP); they sit in amn_app_origin (no access for anyone but the
--     functions below), are deleted after 180 days, and the admin sees "sent from the same
--     network/device as AMN-… (n requests in 30 days)". Never shown to givers.

create extension if not exists pg_trgm with schema extensions;

-- ── request columns (written only by our backend or the admin) ──
alter table public.applications add column if not exists similar_to text;
alter table public.applications add column if not exists similar_pct int;
alter table public.applications drop constraint if exists applications_similar_pct_check;
alter table public.applications add  constraint applications_similar_pct_check
  check (similar_pct is null or similar_pct between 0 and 100);

create or replace function public.amn_app_sim_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.similar_to := null; new.similar_pct := null; new.dup_of := null;
  else
    new.similar_to := old.similar_to; new.similar_pct := old.similar_pct; new.dup_of := old.dup_of;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_sim_guard() from public, anon, authenticated;
drop trigger if exists amn_app_sim_guard on public.applications;
create trigger amn_app_sim_guard before insert or update on public.applications
  for each row execute function public.amn_app_sim_guard();

-- Trigram index on the masked story, in whichever schema pg_trgm lives.
do $$
declare s text;
begin
  select n.nspname into s from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pg_trgm';
  execute format('create index if not exists applications_story_trgm on public.applications using gin (public.amn_mask(situation) %I.gin_trgm_ops)', s);
end $$;

-- The closest earlier request (last 180 days) to a masked text, at or above the threshold.
create or replace function public.amn_similar(p_masked text, p_not uuid default null)
returns table (ref text, pct int)
language plpgsql volatile security definer set search_path = public, extensions as $$
declare thr numeric;
begin
  thr := coalesce((select nullif(regexp_replace(s.value, '[^0-9.]', '', 'g'), '')::numeric
                     from public.amn_settings s where s.key = 'similar_threshold'), 0.6);
  thr := least(greatest(thr, 0.3), 0.95);
  perform set_config('pg_trgm.similarity_threshold', thr::text, true);
  return query
    select a.ref, floor(similarity(public.amn_mask(a.situation), p_masked) * 100)::int
      from public.applications a
     where a.created_at > now() - interval '180 days'
       and (p_not is null or a.id <> p_not)
       and public.amn_mask(a.situation) % p_masked
       and similarity(public.amn_mask(a.situation), p_masked) >= thr
     order by similarity(public.amn_mask(a.situation), p_masked) desc, a.created_at
     limit 1;
end $$;
revoke all on function public.amn_similar(text, uuid) from public, anon, authenticated;

-- ── e-mail confirmation codes ──
create table if not exists public.amn_email_codes (
  id          bigint generated always as identity primary key,
  email_hash  text not null,
  ip_hash     text,
  salt        text not null,
  code_hash   text not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  attempts    int not null default 0,
  used_at     timestamptz
);
create index if not exists amn_email_codes_email on public.amn_email_codes(email_hash, created_at);
create index if not exists amn_email_codes_ip on public.amn_email_codes(ip_hash, created_at);
alter table public.amn_email_codes enable row level security;     -- no policies: only the functions below
revoke all on public.amn_email_codes from anon, authenticated;

create or replace function public.amn_email_key(p_email text) returns text
language sql immutable as $$
  select case when public.amn_email_norm(p_email) is null then null
              else public.amn_hash('amn-email:' || public.amn_email_norm(p_email)) end
$$;

-- Backend: store a new code. Returns 'ok', 'email_invalid' or 'rate_limited'.
create or replace function public.amn_code_put(p_secret text, p_email text, p_code text, p_ip text default null)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare k text := public.amn_email_key(p_email); ip text; s text;
begin
  perform public.amn_svc(p_secret);
  if k is null then return 'email_invalid'; end if;
  if coalesce(p_code, '') !~ '^[0-9]{6}$' then raise exception 'bad code'; end if;
  ip := case when p_ip ~ '^[0-9a-f]{64}$' then p_ip end;
  perform pg_advisory_xact_lock(727272);
  delete from public.amn_email_codes c where c.created_at < now() - interval '2 days';
  if (select count(*) from public.amn_email_codes c where c.email_hash = k and c.created_at > now() - interval '15 minutes') >= 3
     or (select count(*) from public.amn_email_codes c where c.email_hash = k and c.created_at > now() - interval '1 day') >= 10
     or (ip is not null and (
         (select count(*) from public.amn_email_codes c where c.ip_hash = ip and c.created_at > now() - interval '15 minutes') >= 5
      or (select count(*) from public.amn_email_codes c where c.ip_hash = ip and c.created_at > now() - interval '1 day') >= 20)) then
    return 'rate_limited';
  end if;
  s := encode(gen_random_bytes(16), 'hex');
  insert into public.amn_email_codes (email_hash, ip_hash, salt, code_hash, expires_at)
  values (k, ip, s, public.amn_hash(s || ':' || k || ':' || p_code), now() + interval '15 minutes');
  return 'ok';
end $$;

-- Internal: check a code for an e-mail key. 'ok' | 'invalid' | 'none' (no live code left).
create or replace function public.amn_code_verify(k text, p_code text, p_consume boolean) returns text
language plpgsql security definer set search_path = public as $$
declare ok_id bigint;
begin
  if k is null then return 'none'; end if;
  if not exists (select 1 from public.amn_email_codes c
                  where c.email_hash = k and c.used_at is null and c.expires_at > now() and c.attempts < 5) then
    return 'none';
  end if;
  if coalesce(p_code, '') ~ '^[0-9]{6}$' then
    select c.id into ok_id from public.amn_email_codes c
     where c.email_hash = k and c.used_at is null and c.expires_at > now() and c.attempts < 5
       and c.code_hash = public.amn_hash(c.salt || ':' || k || ':' || p_code)
     order by c.created_at desc limit 1;
  end if;
  if ok_id is not null then
    if p_consume then
      update public.amn_email_codes c set used_at = now() where c.email_hash = k and c.used_at is null;
    end if;
    return 'ok';
  end if;
  update public.amn_email_codes c set attempts = c.attempts + 1
   where c.email_hash = k and c.used_at is null and c.expires_at > now() and c.attempts < 5;
  return 'invalid';
end $$;
revoke all on function public.amn_code_verify(text, text, boolean) from public, anon, authenticated;

-- Backend: check (and by default use up) a code. Same answers as amn_code_verify.
create or replace function public.amn_code_check(p_secret text, p_email text, p_code text, p_consume boolean default true)
returns text
language plpgsql security definer set search_path = public as $$
begin
  perform public.amn_svc(p_secret);
  perform pg_advisory_xact_lock(727272);
  return public.amn_code_verify(public.amn_email_key(p_email), p_code, p_consume);
end $$;

revoke execute on function public.amn_code_put(text, text, text, text), public.amn_code_check(text, text, text, boolean)
  from public, authenticated;
grant  execute on function public.amn_code_put(text, text, text, text), public.amn_code_check(text, text, text, boolean)
  to anon;   -- the secret is the lock

-- ── where a request came from: salted hashes only ──
create table if not exists public.amn_app_origin (
  application_id uuid primary key references public.applications(id) on delete cascade,
  net_hash       text check (net_hash ~ '^[0-9a-f]{64}$'),
  dev_hash       text check (dev_hash ~ '^[0-9a-f]{64}$'),
  created_at     timestamptz not null default now()
);
create index if not exists amn_app_origin_net on public.amn_app_origin(net_hash, created_at);
create index if not exists amn_app_origin_dev on public.amn_app_origin(dev_hash, created_at);
alter table public.amn_app_origin enable row level security;      -- no policies: only the functions below
revoke all on public.amn_app_origin from anon, authenticated;

-- Admin: requests sent from the same network / device as another one within 30 days.
-- p_app = one request (its card), or null = all (the inbox). Totals include the request itself.
create or replace function public.admin_origin_matches(p_app uuid default null)
returns table (id uuid, net_n int, net_refs text[], dev_n int, dev_refs text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
    select m.application_id,
           (1 + (select count(*) from public.amn_app_origin x
                   where x.net_hash = m.net_hash and x.application_id <> m.application_id
                     and x.created_at between m.created_at - interval '30 days' and m.created_at + interval '30 days'))::int,
           array(select a.ref from public.amn_app_origin x join public.applications a on a.id = x.application_id
                  where x.net_hash = m.net_hash and x.application_id <> m.application_id
                    and x.created_at between m.created_at - interval '30 days' and m.created_at + interval '30 days'
                  order by x.created_at desc limit 5),
           (1 + (select count(*) from public.amn_app_origin x
                   where x.dev_hash = m.dev_hash and x.application_id <> m.application_id
                     and x.created_at between m.created_at - interval '30 days' and m.created_at + interval '30 days'))::int,
           array(select a.ref from public.amn_app_origin x join public.applications a on a.id = x.application_id
                  where x.dev_hash = m.dev_hash and x.application_id <> m.application_id
                    and x.created_at between m.created_at - interval '30 days' and m.created_at + interval '30 days'
                  order by x.created_at desc limit 5)
      from public.amn_app_origin m
     where (p_app is null or m.application_id = p_app)
       and m.net_hash is not null
       and exists (select 1 from public.amn_app_origin x
                    where x.net_hash = m.net_hash and x.application_id <> m.application_id
                      and x.created_at between m.created_at - interval '30 days' and m.created_at + interval '30 days');
end $$;
revoke execute on function public.admin_origin_matches(uuid) from public, anon;
grant  execute on function public.admin_origin_matches(uuid) to authenticated;

-- ── intake v7 = intake v6 (matching-6.sql) + e-mail code + similar text + network/device hashes ──
-- Same signature and return type as v6, so create or replace keeps the grants; they are set again below.
create or replace function public.intake_request(p_secret text, p jsonb)
returns table (id uuid, ref text, error text)
language plpgsql security definer set search_path = public as $$
declare r public.applications; h text; d text; l text; ph text; ch text; en text; pn text;
        old_ref text; old_id uuid; cap int; n int; cs text[]; ms text; s_ref text; s_pct int; v text;
begin
  perform public.amn_svc(p_secret);
  perform pg_advisory_xact_lock(717171);     -- one intake at a time: no race between two equal forms

  cap := coalesce((select nullif(regexp_replace(s.value, '[^0-9]', '', 'g'), '')::int
                     from public.amn_settings s where s.key = 'intake_daily_cap'), 200);
  select count(*) into n from public.applications a where a.source = 'web' and a.created_at > now() - interval '1 day';
  if n >= cap then
    return query select null::uuid, null::text, 'daily_cap'::text; return;
  end if;

  en := public.amn_email_norm(p->>'email');
  -- E-mail confirmation (backend flag EMAIL_VERIFY_ENABLED): checked before anything else, so whoever
  -- types someone else's e-mail learns nothing. Phone-only requests need no code.
  if coalesce((p->>'email_verify')::boolean, false) and en is not null then
    if coalesce(p->>'email_code', '') = '' then
      return query select null::uuid, null::text, 'email_code_required'::text; return;
    end if;
    perform pg_advisory_xact_lock(727272);
    v := public.amn_code_verify(public.amn_email_key(p->>'email'), p->>'email_code', false);
    if v <> 'ok' then
      return query select null::uuid, null::text, 'email_code_invalid'::text; return;
    end if;
  end if;

  ph := nullif(left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  if ph is not null and char_length(regexp_replace(ph, '\D', '', 'g')) < 7 then ph := null; end if;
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
  if d is null then
    ms := public.amn_mask(left(p->>'story', 3000));
    select x.ref, x.pct into s_ref, s_pct from public.amn_similar(ms) x;
  end if;
  ch := case when p->>'channel' in ('whatsapp','telegram','email') then p->>'channel' end;
  cs := public.amn_evidence_clean(case when jsonb_typeof(p->'can_show') = 'array'
          then array(select x from jsonb_array_elements_text(p->'can_show') x limit 20) end);
  insert into public.applications (full_name, email, phone, contact_channel, region, country, household_size, dependents,
      monthly_income, monthly_expenses, currency, categories, needs, months_in_need, situation,
      show_first_name, lang, consent, source, contact_consent, story_hash, dup_of, can_show, similar_to, similar_pct)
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
          coalesce((p->>'contact_consent')::boolean, false), h, d, cs, s_ref, s_pct)
  returning * into r;

  -- the code is used up only now that the request is saved
  if coalesce((p->>'email_verify')::boolean, false) and en is not null then
    perform public.amn_code_verify(public.amn_email_key(p->>'email'), p->>'email_code', true);
  end if;
  if d is not null then
    perform public.amn_log(r.id, 'same_text', 'system', jsonb_build_object('ref', d));
  elsif s_ref is not null then
    perform public.amn_log(r.id, 'similar_text', 'system', jsonb_build_object('ref', s_ref, 'pct', s_pct));
  end if;
  if coalesce(p->>'net_hash', '') ~ '^[0-9a-f]{64}$' then
    delete from public.amn_app_origin o where o.created_at < now() - interval '180 days';
    insert into public.amn_app_origin (application_id, net_hash, dev_hash)
    values (r.id, p->>'net_hash', case when p->>'dev_hash' ~ '^[0-9a-f]{64}$' then p->>'dev_hash' end)
    on conflict (application_id) do nothing;
  end if;

  l := coalesce(r.lang, 'en');
  if r.email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform public.amn_mail(array[r.email], replace(public.amn_t(l, 'got_s'), '{ref}', r.ref),
                            replace(public.amn_t(l, 'got_b'), '{ref}', r.ref));
  end if;
  return query select r.id, r.ref, null::text;
end $$;
revoke execute on function public.intake_request(text, jsonb) from public, authenticated;
grant  execute on function public.intake_request(text, jsonb) to anon;   -- the secret is the lock

-- ── claim_review v4 = v3 (matching-3.sql) + "very similar to another request" (percentage only) ──
create or replace function public.claim_review(p_secret text, p_id uuid, p_force boolean default false)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications; cap int; n int;
begin
  perform public.amn_svc(p_secret);
  perform pg_advisory_xact_lock(616161);
  select * into a from public.applications where applications.id = p_id for update;
  if not found then raise exception 'not found'; end if;
  if a.ai_state = 'done' and not p_force then return null; end if;
  if a.ai_state = 'pending' and a.ai_at > now() - interval '3 minutes' then return null; end if;
  cap := coalesce((select nullif(regexp_replace(value, '[^0-9]', '', 'g'), '')::int
                     from public.amn_settings where key = 'ai_daily_cap'), 30);
  select count(*) into n from public.applications where ai_at > now() - interval '1 day';
  if n >= cap then raise exception 'daily cap reached'; end if;
  update public.applications set ai_state = 'pending', ai_at = now() where applications.id = p_id;
  return jsonb_build_object('ref', a.ref, 'country', a.country, 'city', a.region,
    'household_size', a.household_size, 'children_or_dependents', a.dependents,
    'monthly_income', a.monthly_income, 'monthly_expenses', a.monthly_expenses, 'currency', a.currency,
    'categories', a.categories, 'needs', a.needs, 'months_in_need', a.months_in_need,
    'story', public.amn_mask(a.situation), 'applicant_language', a.lang,
    'same_story_already_sent_as', a.dup_of,
    'story_very_similar_to_another_request_percent', case when a.similar_to is not null then a.similar_pct end,
    'applicant_answers_to_follow_up_questions', nullif(public.amn_mask(a.answers), ''));
end $$;
revoke execute on function public.claim_review(text, uuid, boolean) from public, authenticated;
grant  execute on function public.claim_review(text, uuid, boolean) to anon;   -- the secret is the lock

-- ── givers' feed v7 = v6 + text_warn ('same' | 'similar' | null), never the other request ──
drop function if exists public.open_requests();
create function public.open_requests()
returns table (id uuid, ref text, first_name text, country text, region text, household_size int,
               dependents int, monthly_income numeric, monthly_expenses numeric, currency text,
               categories text[], needs text[], months_in_need int, story text, ai_review jsonb,
               created_at timestamptz, offers int, my_offer boolean, story_tr jsonb, lang text,
               can_show text[], seen jsonb, notes int, text_warn text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_giver() then raise exception 'givers only'; end if;
  return query
    select a.id, a.ref,
           case when a.show_first_name then split_part(trim(a.full_name), ' ', 1) end,
           a.country, a.region, a.household_size, a.dependents, a.monthly_income, a.monthly_expenses,
           a.currency, a.categories, a.needs, a.months_in_need, public.amn_mask(a.situation),
           a.ai_review, a.created_at,
           (select count(*)::int from public.offers o where o.application_id = a.id),
           exists (select 1 from public.offers o where o.application_id = a.id and o.giver_id = auth.uid()),
           a.story_tr, a.lang, a.can_show, a.seen,
           (select count(*)::int from public.giver_notes g where g.application_id = a.id and g.status = 'approved'),
           case when a.dup_of is not null then 'same' when a.similar_to is not null then 'similar' end
      from public.applications a
     where a.listed and a.status not in ('rejected','paid')
     order by a.created_at desc;
end $$;
revoke execute on function public.open_requests() from public, anon;
grant  execute on function public.open_requests() to authenticated;
