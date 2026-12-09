-- AM Network — matching part 10 on amnetwork.io/supabase/ (9 Dec 2026): status check, story consent,
-- "read by the team" and bulk actions for the admin.
-- Run in Supabase → SQL Editor AFTER matching-7.sql (part 9). Additive and safe to re-run;
-- it deletes no requests.
--
--  1) Status check for applicants (amnetwork.io/status/). Our backend (/requests/status, rate-limited
--     per IP) calls request_status(secret, ref, e-mail or phone). The answer is ONLY one word:
--     received · read · listed · offer · connected · closed — or not_found when the number and the
--     e-mail/phone do not belong together (same answer for a wrong number and a wrong e-mail), or
--     rate_limited after 10 tries for one number in an hour. Nothing else about the request leaves
--     the database: no name, no story, no dates, no giver.
--  2) story_consent: the optional tick on /apply/ — "after help is given, AM Network may share my story
--     anonymously (no name, photo or contacts)". Default false. Set only at intake; the admin sees it.
--  3) read_at: the first time the admin opens a request card the cabinet calls admin_mark_read();
--     the history gets "read by the team" (by admin) and the status check moves to "read".
--  4) admin_bulk(ids, action): show to givers / hide from givers / reject many requests at once.
--     Admin only. Each change goes through the same table triggers as one-by-one, so every request's
--     history still says "shown to givers · by admin" (matching-4.sql). Paid or rejected requests are
--     skipped. At most 200 requests per call.

-- ── columns ──
alter table public.applications add column if not exists story_consent boolean not null default false;
alter table public.applications add column if not exists read_at timestamptz;

-- Only intake (our backend) or the admin may set these two.
create or replace function public.amn_app_p10_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.story_consent := false; new.read_at := null;
  else
    new.story_consent := old.story_consent; new.read_at := old.read_at;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_p10_guard() from public, anon, authenticated;
drop trigger if exists amn_app_p10_guard on public.applications;
create trigger amn_app_p10_guard before insert or update on public.applications
  for each row execute function public.amn_app_p10_guard();

-- ── intake v8 = intake v7 (matching-7.sql) + story_consent ──
-- Same signature and return type as v7, so create or replace keeps the grants; they are set again below.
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
      show_first_name, lang, consent, source, contact_consent, story_hash, dup_of, can_show, similar_to, similar_pct,
      story_consent)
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
          coalesce((p->>'contact_consent')::boolean, false), h, d, cs, s_ref, s_pct,
          coalesce(case when jsonb_typeof(p->'story_consent') = 'boolean' then (p->>'story_consent')::boolean end, false))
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

-- ── "read by the team" ──
create or replace function public.admin_mark_read(p_app uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.applications a set read_at = now() where a.id = p_app and a.read_at is null;
  get diagnostics n = row_count;
  if n > 0 then perform public.amn_log(p_app, 'read', 'admin'); end if;
  return n > 0;
end $$;
revoke execute on function public.admin_mark_read(uuid) from public, anon;
grant  execute on function public.admin_mark_read(uuid) to authenticated;

-- ── status check (backend only, with the shared secret) ──
create table if not exists public.amn_status_tries (
  key_hash text not null,
  at       timestamptz not null default now()
);
create index if not exists amn_status_tries_key on public.amn_status_tries(key_hash, at);
alter table public.amn_status_tries enable row level security;   -- no policies: only the function below
revoke all on public.amn_status_tries from anon, authenticated;

-- The stage of one request, in the words the applicant sees. Internal.
create or replace function public.amn_public_stage(a public.applications) returns text
language sql stable security definer set search_path = public as $$
  select case
    when a.status in ('rejected', 'paid') then 'closed'
    when exists (select 1 from public.offers o where o.application_id = a.id and o.status in ('connected', 'helped')) then 'connected'
    when exists (select 1 from public.offers o where o.application_id = a.id) then 'offer'
    when a.listed then 'listed'
    when a.read_at is not null or a.status <> 'new'
      or exists (select 1 from public.events e where e.application_id = a.id and e.detail->>'by' = 'admin') then 'read'
    else 'received' end
$$;
revoke all on function public.amn_public_stage(public.applications) from public, anon, authenticated;

-- p_contact = the e-mail or the phone number given in the request.
create or replace function public.request_status(p_secret text, p_ref text, p_contact text)
returns text
language plpgsql security definer set search_path = public as $$
declare rf text := upper(btrim(coalesce(p_ref, ''))); k text; a public.applications; en text; pn text;
begin
  perform public.amn_svc(p_secret);
  if rf !~ '^AMN-\d{4}-\d{1,8}$' or char_length(coalesce(p_contact, '')) > 160 then return 'not_found'; end if;
  k := public.amn_hash('amn-status:' || rf);
  perform pg_advisory_xact_lock(737373);
  delete from public.amn_status_tries t where t.at < now() - interval '1 day';
  if (select count(*) from public.amn_status_tries t where t.key_hash = k and t.at > now() - interval '1 hour') >= 10 then
    return 'rate_limited';
  end if;
  insert into public.amn_status_tries (key_hash) values (k);
  if position('@' in coalesce(p_contact, '')) > 0 then
    en := public.amn_email_norm(p_contact);
  else
    pn := public.amn_phone_norm(p_contact);
  end if;
  -- one lookup whatever was typed, so a wrong number and a wrong contact take the same path
  select * into a from public.applications x
   where x.ref = rf
     and ((en is not null and x.email_norm = en) or (pn is not null and x.phone_norm = pn))
   limit 1;
  if not found then return 'not_found'; end if;
  return public.amn_public_stage(a);
end $$;
revoke execute on function public.request_status(text, text, text) from public, authenticated;
grant  execute on function public.request_status(text, text, text) to anon;   -- the secret is the lock

-- ── bulk actions (admin) ──
-- p_action: 'list' (show to givers), 'unlist' (hide from givers) or 'reject'. Returns how many changed.
create or replace function public.admin_bulk(p_ids uuid[], p_action text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_action not in ('list', 'unlist', 'reject') then raise exception 'bad action'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 then return 0; end if;
  if cardinality(p_ids) > 200 then raise exception 'too many at once (max 200)'; end if;
  if p_action = 'reject' then
    update public.applications a set status = 'rejected', listed = false
     where a.id = any(p_ids) and a.status not in ('rejected', 'paid');
  else
    update public.applications a set listed = (p_action = 'list')
     where a.id = any(p_ids) and a.status not in ('rejected', 'paid') and a.listed is distinct from (p_action = 'list');
  end if;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.admin_bulk(uuid[], text) from public, anon;
grant  execute on function public.admin_bulk(uuid[], text) to authenticated;
