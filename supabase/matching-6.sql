-- AM Network — matching part 8 on amnetwork.io/supabase/ (2 Dec 2026):
--   1) "What the applicant can show" and what the AM Network admin has seen
--   2) notes from givers who checked a request, shown to the next giver after the admin approves them
-- Run in Supabase → SQL Editor AFTER matching.sql, matching-2.sql, matching-3.sql, matching-4.sql
-- and matching-5.sql (part 7). Additive and safe to re-run; it deletes no data.
--
--  • applications.can_show text[]: in /apply/ the applicant ticks what they CAN show a giver on
--    request (identity document, income papers, family papers, medical papers, debt/rent/bills
--    papers, a local person who can confirm, photos). Nothing is uploaded — it is their own word.
--  • applications.seen jsonb {key: date}: the admin ticks "seen by AM Network admin" per item, with
--    the date. Only the admin can set it (admin_set_seen), every tick is written to the history.
--  • Givers' feed (open_requests) shows, per item, either "says they can show it" or "seen by the
--    AM Network admin on <date>". Documents themselves are never stored or shown.
--  • giver_notes: an approved giver who checked a request can leave a short note (10–500 characters,
--    phone numbers and e-mails masked) for the next giver. Max 3 notes per giver per request and
--    10 per giver per day. A note is shown to other givers only after the admin approves it.

-- ── the fixed list of evidence items (same keys, same order as the backend and the pages) ──
create or replace function public.amn_evidence_keys() returns text[]
language sql immutable as $$
  select array['id_doc','income_proof','household_proof','medical','debt_rent','local_ref','photos']::text[]
$$;
grant execute on function public.amn_evidence_keys() to anon, authenticated;

-- Keep only known keys, each once, in the fixed order.
create or replace function public.amn_evidence_clean(p text[]) returns text[]
language sql immutable as $$
  select coalesce(array(select k from unnest(public.amn_evidence_keys()) with ordinality as e(k, n)
                         where k = any(coalesce(p, '{}'::text[])) order by n), '{}'::text[])
$$;

alter table public.applications add column if not exists can_show text[] not null default '{}';
alter table public.applications add column if not exists seen jsonb not null default '{}'::jsonb;
alter table public.applications drop constraint if exists applications_can_show_check;
alter table public.applications add  constraint applications_can_show_check
  check (can_show <@ array['id_doc','income_proof','household_proof','medical','debt_rent','local_ref','photos']::text[]);
alter table public.applications drop constraint if exists applications_seen_check;
alter table public.applications add  constraint applications_seen_check check (jsonb_typeof(seen) = 'object');

-- Nobody but the admin (or our backend) can write "seen"; can_show is always cleaned.
create or replace function public.amn_app_evidence() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.can_show := public.amn_evidence_clean(new.can_show);
  if coalesce(current_setting('amn.svc', true), '') = '1' or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then new.seen := '{}'::jsonb; else new.seen := old.seen; end if;
  return new;
end $$;
revoke all on function public.amn_app_evidence() from public, anon, authenticated;
drop trigger if exists amn_app_evidence on public.applications;
create trigger amn_app_evidence before insert or update on public.applications
  for each row execute function public.amn_app_evidence();

-- ── intake v6 = intake v5 (matching-5.sql) + can_show ──
create or replace function public.intake_request(p_secret text, p jsonb)
returns table (id uuid, ref text, error text)
language plpgsql security definer set search_path = public as $$
declare r public.applications; h text; d text; l text; ph text; ch text; en text; pn text;
        old_ref text; old_id uuid; cap int; n int; cs text[];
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
  cs := public.amn_evidence_clean(case when jsonb_typeof(p->'can_show') = 'array'
          then array(select x from jsonb_array_elements_text(p->'can_show') x limit 20) end);
  insert into public.applications (full_name, email, phone, contact_channel, region, country, household_size, dependents,
      monthly_income, monthly_expenses, currency, categories, needs, months_in_need, situation,
      show_first_name, lang, consent, source, contact_consent, story_hash, dup_of, can_show)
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
          coalesce((p->>'contact_consent')::boolean, false), h, d, cs)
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

-- ── admin: "seen by AM Network admin" per item, with the date ──
create or replace function public.admin_set_seen(p_app uuid, p_key text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_key is null or not (p_key = any(public.amn_evidence_keys())) then raise exception 'unknown item'; end if;
  update public.applications a
     set seen = case when p_on then a.seen || jsonb_build_object(p_key, to_char(now() at time zone 'utc', 'YYYY-MM-DD'))
                     else a.seen - p_key end
   where a.id = p_app
   returning a.seen into s;
  if not found then raise exception 'not found'; end if;
  perform public.amn_log(p_app, case when p_on then 'seen' else 'unseen' end, 'admin', jsonb_build_object('key', p_key));
  return s;
end $$;
revoke execute on function public.admin_set_seen(uuid, text, boolean) from public, anon;
grant  execute on function public.admin_set_seen(uuid, text, boolean) to authenticated;

-- ── notes from givers ──
create table if not exists public.giver_notes (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  author         uuid not null references public.profiles(id) on delete cascade,
  body           text not null check (char_length(body) between 10 and 500),
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now(),
  decided_at     timestamptz
);
create index if not exists giver_notes_app on public.giver_notes(application_id, created_at);
create index if not exists giver_notes_author on public.giver_notes(author, created_at);
alter table public.giver_notes enable row level security;          -- no policies: only the functions below
revoke all on public.giver_notes from anon, authenticated;

create or replace function public.add_note(p_app uuid, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare b text; n int; nid uuid;
begin
  if not public.is_giver() then raise exception 'givers only'; end if;
  if not exists (select 1 from public.applications a where a.id = p_app and a.listed and a.status not in ('rejected','paid')) then
    raise exception 'not open';
  end if;
  if char_length(btrim(coalesce(p_body, ''))) > 500 then raise exception 'note too long'; end if;
  b := public.amn_mask(btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]+', ' ', 'g')));
  if char_length(b) < 10 then raise exception 'note too short'; end if;
  perform pg_advisory_xact_lock(818181);
  select count(*) into n from public.giver_notes g where g.author = auth.uid() and g.application_id = p_app;
  if n >= 3 then raise exception 'note limit for this request'; end if;
  select count(*) into n from public.giver_notes g where g.author = auth.uid() and g.created_at > now() - interval '1 day';
  if n >= 10 then raise exception 'note limit for today'; end if;
  insert into public.giver_notes (application_id, author, body) values (p_app, auth.uid(), left(b, 500))
    returning id into nid;
  perform public.amn_log(p_app, 'note', public.amn_role_of(auth.uid()));
  return nid;
end $$;

-- Notes on one request. Givers: approved notes + their own (any status). Admin: all.
create or replace function public.request_notes(p_app uuid)
returns table (id uuid, body text, org_name text, created_at timestamptz, decided_at timestamptz,
               status text, mine boolean)
language plpgsql stable security definer set search_path = public as $$
declare adm boolean := public.is_admin();
begin
  if not public.is_giver() then raise exception 'givers only'; end if;
  if not adm and not exists (select 1 from public.applications a where a.id = p_app and a.listed) then
    raise exception 'not open';
  end if;
  return query
    select g.id, g.body, nullif(btrim(p.org_name), ''), g.created_at, g.decided_at, g.status, g.author = auth.uid()
      from public.giver_notes g left join public.profiles p on p.id = g.author
     where g.application_id = p_app and (adm or g.status = 'approved' or g.author = auth.uid())
     order by g.created_at;
end $$;

-- Admin: notes waiting for a decision.
create or replace function public.admin_notes()
returns table (id uuid, application_id uuid, ref text, body text, org_name text, author_email text,
               created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
    select g.id, g.application_id, a.ref, g.body, nullif(btrim(p.org_name), ''), p.email, g.created_at
      from public.giver_notes g join public.applications a on a.id = g.application_id
      left join public.profiles p on p.id = g.author
     where g.status = 'pending'
     order by g.created_at;
end $$;

create or replace function public.moderate_note(p_id uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare app uuid;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.giver_notes g set status = case when p_approve then 'approved' else 'rejected' end, decided_at = now()
   where g.id = p_id returning g.application_id into app;
  if not found then raise exception 'not found'; end if;
  perform public.amn_log(app, case when p_approve then 'note_approved' else 'note_rejected' end, 'admin');
end $$;

revoke execute on function public.add_note(uuid, text), public.request_notes(uuid), public.admin_notes(),
                           public.moderate_note(uuid, boolean) from public, anon;
grant  execute on function public.add_note(uuid, text), public.request_notes(uuid), public.admin_notes(),
                           public.moderate_note(uuid, boolean) to authenticated;

-- ── givers' feed v6 = v3 + can_show, seen, number of approved notes ──
drop function if exists public.open_requests();
create function public.open_requests()
returns table (id uuid, ref text, first_name text, country text, region text, household_size int,
               dependents int, monthly_income numeric, monthly_expenses numeric, currency text,
               categories text[], needs text[], months_in_need int, story text, ai_review jsonb,
               created_at timestamptz, offers int, my_offer boolean, story_tr jsonb, lang text,
               can_show text[], seen jsonb, notes int)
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
           (select count(*)::int from public.giver_notes g where g.application_id = a.id and g.status = 'approved')
      from public.applications a
     where a.listed and a.status not in ('rejected','paid')
     order by a.created_at desc;
end $$;
revoke execute on function public.open_requests() from public, anon;
grant  execute on function public.open_requests() to authenticated;
