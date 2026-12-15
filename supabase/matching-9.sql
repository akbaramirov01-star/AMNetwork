-- AM Network — matching part 11 on amnetwork.io/supabase/ (14 Dec 2026): kind e-mails to applicants,
-- "e-mail me my reference number", requests sent by a helper on behalf of someone else.
-- Run in Supabase → SQL Editor AFTER matching-8.sql (part 10). Additive and safe to re-run;
-- it deletes no requests.
--
--  1) Applicant notices. When the admin rejects a request, shows it to givers or connects a giver,
--     the cabinet asks our backend (/admin/notify, admin JWT checked there with is_admin()). The
--     backend then calls notify_claim(secret, id, kind): it answers ONLY the applicant's e-mail,
--     language, reference number and (for a rejection) the reason the admin typed — and only when
--     the request really is in that state and no notice of that kind was ever sent for it
--     (amn_notices, one row per request + kind). notify_done() marks it sent and writes
--     "notified_<kind> · by admin" into the history, or frees the slot when the e-mail failed.
--     applications.reject_reason: optional short reason (max 300 characters), admin only.
--  2) Reference reminders. A repeated request (duplicate_contact) and the "Forgot your reference?"
--     form on /status/ e-mail the reference number(s) — always to the e-mail stored in the request,
--     never to an address typed on screen, at most once per request in 24 hours (amn_ref_reminders),
--     and at most 3 lookups per e-mail address a day.
--  3) On behalf of someone else. on_behalf, helper_name, helper_relation, beneficiary_age,
--     cannot_apply_reasons, beneficiary_agrees. The helper's e-mail/phone are the contact fields.
--     A person may have one open request of their own; a helper may have at most 2 open requests
--     for other people (error helper_limit). Givers and the AI see only: on behalf · relation ·
--     age · why the person cannot apply — never a name.

-- ── columns ──
alter table public.applications add column if not exists reject_reason text;
alter table public.applications add column if not exists on_behalf boolean not null default false;
alter table public.applications add column if not exists helper_name text;
alter table public.applications add column if not exists helper_relation text;
alter table public.applications add column if not exists beneficiary_age int;
alter table public.applications add column if not exists cannot_apply_reasons text[] not null default '{}';
alter table public.applications add column if not exists beneficiary_agrees boolean not null default false;

do $$ begin
  alter table public.applications add constraint applications_reject_reason_len
    check (reject_reason is null or char_length(reject_reason) <= 300);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.applications add constraint applications_helper_relation_ok
    check (helper_relation is null or helper_relation in ('neighbour','relative','friend','imam','social_worker','other'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.applications add constraint applications_beneficiary_age_ok
    check (beneficiary_age is null or beneficiary_age between 0 and 120);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.applications add constraint applications_cannot_apply_ok
    check (cannot_apply_reasons <@ array['very_old','no_phone','illness','cannot_read','other']::text[]);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.applications add constraint applications_helper_name_len
    check (helper_name is null or char_length(helper_name) <= 120);
exception when duplicate_object then null; end $$;

-- Only intake (our backend) or the admin may set these.
create or replace function public.amn_app_p11_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.reject_reason := null; new.on_behalf := false; new.helper_name := null; new.helper_relation := null;
    new.beneficiary_age := null; new.cannot_apply_reasons := '{}'; new.beneficiary_agrees := false;
  else
    new.reject_reason := old.reject_reason; new.on_behalf := old.on_behalf; new.helper_name := old.helper_name;
    new.helper_relation := old.helper_relation; new.beneficiary_age := old.beneficiary_age;
    new.cannot_apply_reasons := old.cannot_apply_reasons; new.beneficiary_agrees := old.beneficiary_agrees;
  end if;
  return new;
end $$;
revoke all on function public.amn_app_p11_guard() from public, anon, authenticated;
drop trigger if exists amn_app_p11_guard on public.applications;
create trigger amn_app_p11_guard before insert or update on public.applications
  for each row execute function public.amn_app_p11_guard();

-- ── tables (no policies, no grants: only the functions below) ──
create table if not exists public.amn_notices (
  application_id uuid not null references public.applications(id) on delete cascade,
  kind           text not null check (kind in ('rejected','listed','connected')),
  state          text not null default 'sending' check (state in ('sending','sent')),
  at             timestamptz not null default now(),
  primary key (application_id, kind)
);
alter table public.amn_notices enable row level security;
revoke all on public.amn_notices from anon, authenticated;

create table if not exists public.amn_ref_reminders (
  application_id uuid not null references public.applications(id) on delete cascade,
  at             timestamptz not null default now()
);
create index if not exists amn_ref_reminders_app on public.amn_ref_reminders(application_id, at);
alter table public.amn_ref_reminders enable row level security;
revoke all on public.amn_ref_reminders from anon, authenticated;

-- ── 1) notices: claim (backend, after it checked the admin) and done ──
create or replace function public.notify_claim(p_secret text, p_id uuid, p_kind text, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications; ok boolean; n int; rs text;
begin
  perform public.amn_svc(p_secret);
  if p_kind not in ('rejected','listed','connected') then return jsonb_build_object('skip', 'bad_kind'); end if;
  select * into a from public.applications x where x.id = p_id for update;
  if not found then return jsonb_build_object('skip', 'not_found'); end if;
  ok := case p_kind
          when 'rejected'  then a.status = 'rejected'
          when 'listed'    then a.listed and a.status not in ('rejected','paid')
          else exists (select 1 from public.offers o where o.application_id = a.id and o.status in ('connected','helped'))
        end;
  if not ok then return jsonb_build_object('skip', 'state'); end if;
  if coalesce(a.email, '') !~ '^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$' then return jsonb_build_object('skip', 'no_email'); end if;
  insert into public.amn_notices as s (application_id, kind) values (a.id, p_kind)
  on conflict (application_id, kind) do update set state = 'sending', at = now()
     where s.state = 'sending' and s.at < now() - interval '10 minutes';   -- a send that died half-way
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('skip', 'already'); end if;
  rs := a.reject_reason;
  if p_kind = 'rejected' and rs is null and nullif(btrim(coalesce(p_reason, '')), '') is not null then
    rs := left(btrim(p_reason), 300);
    update public.applications x set reject_reason = rs where x.id = a.id;
  end if;
  return jsonb_build_object('email', a.email, 'lang', coalesce(a.lang, 'en'), 'ref', a.ref,
                            'reason', case when p_kind = 'rejected' then rs end);
end $$;
revoke execute on function public.notify_claim(text, uuid, text, text) from public, authenticated;
grant  execute on function public.notify_claim(text, uuid, text, text) to anon;   -- the secret is the lock

create or replace function public.notify_done(p_secret text, p_id uuid, p_kind text, p_ok boolean)
returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public.amn_svc(p_secret);
  if p_ok then
    update public.amn_notices s set state = 'sent', at = now()
     where s.application_id = p_id and s.kind = p_kind and s.state = 'sending';
    get diagnostics n = row_count;
    if n > 0 then perform public.amn_log(p_id, 'notified_' || p_kind, 'admin'); end if;
  else
    delete from public.amn_notices s where s.application_id = p_id and s.kind = p_kind and s.state = 'sending';
    get diagnostics n = row_count;
  end if;
  return n > 0;
end $$;
revoke execute on function public.notify_done(text, uuid, text, boolean) from public, authenticated;
grant  execute on function public.notify_done(text, uuid, text, boolean) to anon;

-- Which notices were sent for a request (admin; the cabinet shows "✉ sent").
create or replace function public.admin_notices(p_app uuid)
returns table (kind text, state text, at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query select s.kind, s.state, s.at from public.amn_notices s where s.application_id = p_app order by s.at;
end $$;
revoke execute on function public.admin_notices(uuid) from public, anon;
grant  execute on function public.admin_notices(uuid) to authenticated;

-- ── 2) reference reminders ──
-- After a repeated request: the existing request's number, to ITS stored e-mail, once a day at most.
create or replace function public.ref_remind_claim(p_secret text, p_ref text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications;
begin
  perform public.amn_svc(p_secret);
  perform pg_advisory_xact_lock(747474);
  select * into a from public.applications x where x.ref = upper(btrim(coalesce(p_ref, ''))) limit 1;
  if not found or coalesce(a.email, '') !~ '^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$' then return null; end if;
  if exists (select 1 from public.amn_ref_reminders r where r.application_id = a.id and r.at > now() - interval '24 hours') then
    return null;
  end if;
  delete from public.amn_ref_reminders r where r.at < now() - interval '7 days';
  insert into public.amn_ref_reminders (application_id) values (a.id);
  perform public.amn_log(a.id, 'ref_reminded', 'system');
  return jsonb_build_object('email', a.email, 'lang', coalesce(a.lang, 'en'), 'refs', jsonb_build_array(a.ref));
end $$;
revoke execute on function public.ref_remind_claim(text, text) from public, authenticated;
grant  execute on function public.ref_remind_claim(text, text) to anon;

-- "Forgot your reference?" on /status/: the numbers of up to 3 requests of the last 365 days sent with
-- this e-mail, to the e-mail stored in the newest of them. 3 lookups per address a day; a request is
-- reminded at most once in 24 hours. The caller always shows the same answer, found or not.
create or replace function public.ref_remind_by_email(p_secret text, p_email text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare en text := public.amn_email_norm(p_email); k text; ids uuid[]; refs text[]; to_ text; l text;
begin
  perform public.amn_svc(p_secret);
  if en is null or char_length(coalesce(p_email, '')) > 160 then return null; end if;
  perform pg_advisory_xact_lock(747474);
  k := public.amn_hash('amn-remind:' || en);
  delete from public.amn_status_tries t where t.at < now() - interval '1 day';
  if (select count(*) from public.amn_status_tries t where t.key_hash = k and t.at > now() - interval '1 day') >= 3 then
    return null;
  end if;
  insert into public.amn_status_tries (key_hash) values (k);
  select array_agg(x.id order by x.created_at desc), array_agg(x.ref order by x.created_at desc)
    into ids, refs
    from (select a.id, a.ref, a.created_at from public.applications a
           where a.email_norm = en and a.created_at > now() - interval '365 days'
             and coalesce(a.email, '') ~ '^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$'
             and not exists (select 1 from public.amn_ref_reminders r
                              where r.application_id = a.id and r.at > now() - interval '24 hours')
           order by a.created_at desc limit 3) x;
  if ids is null then return null; end if;
  select a.email, coalesce(a.lang, 'en') into to_, l from public.applications a where a.id = ids[1];
  insert into public.amn_ref_reminders (application_id) select unnest(ids);
  perform public.amn_log(i, 'ref_reminded', 'system') from unnest(ids) i;
  return jsonb_build_object('email', to_, 'lang', l, 'refs', to_jsonb(refs));
end $$;
revoke execute on function public.ref_remind_by_email(text, text) from public, authenticated;
grant  execute on function public.ref_remind_by_email(text, text) to anon;

-- ── 3) intake v9 = intake v8 (matching-8.sql) + requests on behalf of someone else ──
-- Same signature and return type as v8, so create or replace keeps the grants; they are set again below.
-- New error: helper_limit (a helper already has 2 open requests for other people).
create or replace function public.intake_request(p_secret text, p jsonb)
returns table (id uuid, ref text, error text)
language plpgsql security definer set search_path = public as $$
declare r public.applications; h text; d text; l text; ph text; ch text; en text; pn text;
        old_ref text; old_id uuid; cap int; n int; cs text[]; ms text; s_ref text; s_pct int; v text;
        ob boolean; rel text; age int; why text[];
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

  ob := coalesce(jsonb_typeof(p->'on_behalf') = 'boolean' and (p->>'on_behalf')::boolean, false);
  if ob then
    if en is null and pn is null then
      return query select null::uuid, null::text, 'helper_contact_required'::text; return;
    end if;
    if not coalesce(jsonb_typeof(p->'beneficiary_agrees') = 'boolean' and (p->>'beneficiary_agrees')::boolean, false) then
      return query select null::uuid, null::text, 'beneficiary_agrees_required'::text; return;
    end if;
    rel := case when p->>'helper_relation' in ('neighbour','relative','friend','imam','social_worker','other')
                then p->>'helper_relation' else 'other' end;
    age := case when coalesce(p->>'beneficiary_age', '') ~ '^\d{1,3}$' and (p->>'beneficiary_age')::int <= 120
                then (p->>'beneficiary_age')::int end;
    why := case when jsonb_typeof(p->'cannot_apply_reasons') = 'array' then
             array(select distinct x from jsonb_array_elements_text(p->'cannot_apply_reasons') x
                    where x in ('very_old','no_phone','illness','cannot_read','other')) else '{}' end;
    -- at most 2 open requests for other people per helper contact
    select count(*) into n from public.applications a
     where a.on_behalf
       and ((en is not null and a.email_norm = en) or (pn is not null and a.phone_norm = pn))
       and a.status not in ('rejected', 'paid')
       and a.created_at > now() - interval '180 days'
       and not exists (select 1 from public.offers o where o.application_id = a.id and o.status = 'helped');
    if n >= 2 then
      return query select null::uuid, null::text, 'helper_limit'::text; return;
    end if;
  else
    -- one open request of one's own (requests a helper sent for other people do not count)
    select a.ref into old_ref from public.applications a
     where not a.on_behalf
       and ((en is not null and a.email_norm = en) or (pn is not null and a.phone_norm = pn))
       and a.status not in ('rejected', 'paid')
       and a.created_at > now() - interval '180 days'
       and not exists (select 1 from public.offers o where o.application_id = a.id and o.status = 'helped')
     order by a.created_at desc limit 1;
    if old_ref is not null then
      update public.applications a set repeat_attempts = a.repeat_attempts + 1 where a.ref = old_ref
        returning a.id into old_id;
      perform public.amn_log(old_id, 'repeat_attempt', 'applicant');
      return query select null::uuid, old_ref, 'duplicate_contact'::text; return;
    end if;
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
      story_consent, on_behalf, helper_name, helper_relation, beneficiary_age, cannot_apply_reasons, beneficiary_agrees)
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
          coalesce(case when jsonb_typeof(p->'story_consent') = 'boolean' then (p->>'story_consent')::boolean end, false),
          coalesce(ob, false),
          case when ob then nullif(left(btrim(coalesce(p->>'helper_name', '')), 120), '') end,
          case when ob then rel end, case when ob then age end,
          case when ob then coalesce(why, '{}') else '{}' end,
          coalesce(ob, false))
  returning * into r;

  if coalesce((p->>'email_verify')::boolean, false) and en is not null then
    perform public.amn_code_verify(public.amn_email_key(p->>'email'), p->>'email_code', true);
  end if;
  if d is not null then
    perform public.amn_log(r.id, 'same_text', 'system', jsonb_build_object('ref', d));
  elsif s_ref is not null then
    perform public.amn_log(r.id, 'similar_text', 'system', jsonb_build_object('ref', s_ref, 'pct', s_pct));
  end if;
  if ob then
    perform public.amn_log(r.id, 'on_behalf', 'applicant', jsonb_build_object('relation', rel));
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

-- ── claim_review v5 = v4 (matching-7.sql) + "sent by a helper" facts (never a name) ──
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
    'applicant_answers_to_follow_up_questions', nullif(public.amn_mask(a.answers), ''))
    || case when a.on_behalf then jsonb_build_object(
         'submitted_on_behalf_by_helper', true,
         'helper_relation_to_person', a.helper_relation,
         'person_age', a.beneficiary_age,
         'why_person_cannot_apply_themselves', to_jsonb(a.cannot_apply_reasons))
       else '{}'::jsonb end;
end $$;
revoke execute on function public.claim_review(text, uuid, boolean) from public, authenticated;
grant  execute on function public.claim_review(text, uuid, boolean) to anon;   -- the secret is the lock

-- ── givers' feed v8 = v7 + on behalf (relation, age, reasons — never the helper's name) ──
drop function if exists public.open_requests();
create function public.open_requests()
returns table (id uuid, ref text, first_name text, country text, region text, household_size int,
               dependents int, monthly_income numeric, monthly_expenses numeric, currency text,
               categories text[], needs text[], months_in_need int, story text, ai_review jsonb,
               created_at timestamptz, offers int, my_offer boolean, story_tr jsonb, lang text,
               can_show text[], seen jsonb, notes int, text_warn text,
               on_behalf boolean, helper_relation text, beneficiary_age int, cannot_apply_reasons text[])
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
           case when a.dup_of is not null then 'same' when a.similar_to is not null then 'similar' end,
           a.on_behalf, case when a.on_behalf then a.helper_relation end,
           case when a.on_behalf then a.beneficiary_age end,
           case when a.on_behalf then a.cannot_apply_reasons else '{}'::text[] end
      from public.applications a
     where a.listed and a.status not in ('rejected','paid')
     order by a.created_at desc;
end $$;
revoke execute on function public.open_requests() from public, anon;
grant  execute on function public.open_requests() to authenticated;

-- ── bulk actions v2 = v1 (matching-8.sql) + optional reason for a rejection ──
-- The 2-argument version is replaced; calls with 2 arguments still work (p_reason defaults to null).
drop function if exists public.admin_bulk(uuid[], text);
create or replace function public.admin_bulk(p_ids uuid[], p_action text, p_reason text default null) returns int
language plpgsql security definer set search_path = public as $$
declare n int; rs text := nullif(left(btrim(coalesce(p_reason, '')), 300), '');
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_action not in ('list', 'unlist', 'reject') then raise exception 'bad action'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 then return 0; end if;
  if cardinality(p_ids) > 200 then raise exception 'too many at once (max 200)'; end if;
  if p_action = 'reject' then
    update public.applications a set status = 'rejected', listed = false,
           reject_reason = coalesce(rs, a.reject_reason)
     where a.id = any(p_ids) and a.status not in ('rejected', 'paid');
  else
    update public.applications a set listed = (p_action = 'list')
     where a.id = any(p_ids) and a.status not in ('rejected', 'paid') and a.listed is distinct from (p_action = 'list');
  end if;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.admin_bulk(uuid[], text, text) from public, anon;
grant  execute on function public.admin_bulk(uuid[], text, text) to authenticated;
