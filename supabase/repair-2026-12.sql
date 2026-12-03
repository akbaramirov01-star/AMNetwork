-- AM Network — REPAIR (3 Dec 2026). Safe to run on the live database; it deletes no data.
-- Why: part 3 (matching-3.sql) had not been applied, so the new request intake (parts 7–8) failed with
-- "column contact_channel does not exist" and requests stopped being saved from 2 Dec 2026.
-- This file is simply parts 3, 4, 7 and 8 in the right order. Run it once: SQL Editor → New query → paste → Run.


-- ════════════ matching-3.sql ════════════
-- AM Network — matching platform, part 3 (25 Nov 2026)
-- Run in Supabase → SQL Editor AFTER matching.sql and matching-2.sql. Additive, safe to re-run.
--  • translations of a request (masked text only) cached per language
--  • the applicant's WhatsApp/Telegram number and preferred channel (never shown to givers or to the AI)
--  • answers to the AI's follow-up questions, pasted by the admin, fed into the next AI review
--  • a secure chat per connection: giver ↔ applicant, the applicant joins by a secret link
--  • two-step login for the admin: once the admin has a verified authenticator app, every admin
--    power in the database requires the second step (AAL2) — a stolen password alone gets nothing

create extension if not exists pgcrypto with schema extensions;

-- ── admin protection: AAL2 required once a TOTP factor is verified ──
create or replace function public.amn_aal() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'aal', 'aal1')
$$;

create or replace function public.is_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare ok boolean; has_factor boolean := false;
begin
  select role = 'admin' into ok from public.profiles where id = auth.uid();
  if not coalesce(ok, false) then return false; end if;
  begin
    select exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified') into has_factor;
  exception when others then has_factor := false;   -- no MFA tables (local tests): plain check
  end;
  return not has_factor or public.amn_aal() = 'aal2';
end $$;
grant execute on function public.is_admin() to authenticated;

-- Small helper the cabinet uses to show "turn on two-step login" / "enter your code".
create or replace function public.admin_security() returns table (is_admin_role boolean, has_factor boolean, aal text)
language plpgsql stable security definer set search_path = public as $$
declare r boolean; f boolean := false;
begin
  select role = 'admin' into r from public.profiles where id = auth.uid();
  begin select exists (select 1 from auth.mfa_factors m where m.user_id = auth.uid() and m.status = 'verified') into f;
  exception when others then f := false; end;
  return query select coalesce(r, false), f, public.amn_aal();
end $$;
revoke execute on function public.admin_security() from public, anon;
grant  execute on function public.admin_security() to authenticated;

-- ── request fields ──
alter table public.applications add column if not exists story_tr jsonb not null default '{}'::jsonb;  -- {lang: masked translation}
alter table public.applications add column if not exists answers text check (char_length(answers) <= 4000);
alter table public.applications add column if not exists contact_channel text check (contact_channel in ('whatsapp','telegram','email'));

-- AI usage log (translations), for a daily cap kept in the database.
create table if not exists public.amn_ai_log (id bigint generated always as identity primary key, kind text not null, at timestamptz not null default now());
alter table public.amn_ai_log enable row level security;
revoke all on public.amn_ai_log from anon, authenticated;

-- Later parts (7, 8) change this function's return type, so drop it first: part 3 stays re-runnable.
drop function if exists public.intake_request(text, jsonb);
-- intake v3: + messenger number and channel (digits only; shown to the admin, never to givers or the AI)
create or replace function public.intake_request(p_secret text, p jsonb)
returns table (id uuid, ref text)
language plpgsql security definer set search_path = public as $$
declare r public.applications; h text; d text; l text; ph text; ch text;
begin
  perform public.amn_svc(p_secret);
  h := md5(lower(regexp_replace(coalesce(p->>'story', ''), '[^[:alnum:]]+', '', 'g')));
  select a.ref into d from public.applications a where a.story_hash = h order by a.created_at limit 1;
  ph := nullif(left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  if ph is not null and char_length(regexp_replace(ph, '\D', '', 'g')) < 7 then ph := null; end if;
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
          coalesce(array(select jsonb_array_elements_text(p->'categories')), '{}'),
          coalesce(array(select jsonb_array_elements_text(p->'needs')), '{}'),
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
  return query select r.id, r.ref;
end $$;

-- claim_review v3: + the applicant's answers (masked)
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
    'applicant_answers_to_follow_up_questions', nullif(public.amn_mask(a.answers), ''));
end $$;

-- Translation: who may ask (admin, or an approved giver for a listed request), the masked text,
-- and the cache. Called by the backend with the user's token (may) and the shared secret (get/save).
create or replace function public.may_translate(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or (public.is_giver() and exists (
    select 1 from public.applications a where a.id = p_id and a.listed and a.status not in ('rejected','paid')))
$$;
create or replace function public.translation_source(p_secret text, p_id uuid, p_lang text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications; n int;
begin
  perform public.amn_svc(p_secret);
  select * into a from public.applications where id = p_id;
  if not found then raise exception 'not found'; end if;
  if a.story_tr ? p_lang then return jsonb_build_object('cached', a.story_tr ->> p_lang); end if;
  select count(*) into n from public.amn_ai_log where kind = 'translate' and at > now() - interval '1 day';
  if n >= coalesce((select nullif(regexp_replace(value, '[^0-9]', '', 'g'), '')::int
                      from public.amn_settings where key = 'translate_daily_cap'), 100) then
    raise exception 'daily cap reached';
  end if;
  insert into public.amn_ai_log(kind) values ('translate');
  return jsonb_build_object('text', public.amn_mask(a.situation), 'answers', nullif(public.amn_mask(a.answers), ''));
end $$;
create or replace function public.save_translation(p_secret text, p_id uuid, p_lang text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.amn_svc(p_secret);
  if p_lang !~ '^[a-z]{2}$' then raise exception 'bad lang'; end if;
  update public.applications set story_tr = story_tr || jsonb_build_object(p_lang, left(p_text, 6000)) where id = p_id;
end $$;
revoke execute on function public.translation_source(text, uuid, text), public.save_translation(text, uuid, text, text) from public, authenticated;
grant  execute on function public.translation_source(text, uuid, text), public.save_translation(text, uuid, text, text) to anon;
revoke execute on function public.may_translate(uuid) from public, anon;
grant  execute on function public.may_translate(uuid) to authenticated;

-- Admin pastes the applicant's answers (then runs the AI review again from the cabinet).
create or replace function public.save_answers(p_id uuid, p_answers text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.applications set answers = nullif(left(trim(p_answers), 4000), ''), story_tr = '{}'::jsonb where id = p_id;
end $$;
revoke execute on function public.save_answers(uuid, text) from public, anon;
grant  execute on function public.save_answers(uuid, text) to authenticated;

-- Givers' feed v3: + cached translations.
drop function if exists public.open_requests();
create function public.open_requests()
returns table (id uuid, ref text, first_name text, country text, region text, household_size int,
               dependents int, monthly_income numeric, monthly_expenses numeric, currency text,
               categories text[], needs text[], months_in_need int, story text, ai_review jsonb,
               created_at timestamptz, offers int, my_offer boolean, story_tr jsonb, lang text)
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
           a.story_tr, a.lang
      from public.applications a
     where a.listed and a.status not in ('rejected','paid')
     order by a.created_at desc;
end $$;
revoke execute on function public.open_requests() from public, anon;
grant  execute on function public.open_requests() to authenticated;

-- ── secure chat ──
-- One chat per connected offer. The applicant joins with a random secret link (only its SHA-256 is
-- stored); the giver and the admin use their accounts. Max 30 messages per hour per side, 2000
-- characters each. Closing a chat or 90 days of silence ends the link.
create table if not exists public.chats (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  offer_id       uuid not null unique references public.offers(id) on delete cascade,
  giver_id       uuid not null references public.profiles(id) on delete cascade,
  token_hash     text not null unique,
  status         text not null default 'open' check (status in ('open','closed')),
  reported       boolean not null default false,
  last_at        timestamptz not null default now(),
  created_at     timestamptz not null default now()
);
create table if not exists public.chat_messages (
  id       bigint generated always as identity primary key,
  chat_id  uuid not null references public.chats(id) on delete cascade,
  sender   text not null check (sender in ('applicant','giver','admin')),
  body     text not null check (char_length(body) between 1 and 2000),
  at       timestamptz not null default now()
);
create index if not exists chat_messages_chat on public.chat_messages(chat_id, id);
alter table public.chats enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chats, public.chat_messages from anon, authenticated;   -- only through the functions below

create or replace function public.amn_hash(t text) returns text
language sql immutable as $$ select encode(extensions.digest(convert_to(t, 'UTF8'), 'sha256'), 'hex') $$;

-- Admin opens (or re-issues) the chat for a connected offer; returns the applicant's link token ONCE.
create or replace function public.open_chat(p_offer uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare o public.offers; tok text;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select * into o from public.offers where id = p_offer;
  if not found then raise exception 'not found'; end if;
  if o.status not in ('connected','helped') then raise exception 'connect first'; end if;
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.chats (application_id, offer_id, giver_id, token_hash)
  values (o.application_id, o.id, o.giver_id, public.amn_hash(tok))
  on conflict (offer_id) do update set token_hash = excluded.token_hash, status = 'open', last_at = now();
  return tok;
end $$;

create or replace function public.amn_chat_by_token(p_token text) returns public.chats
language plpgsql stable security definer set search_path = public as $$
declare c public.chats;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{48}$' then raise exception 'bad link'; end if;
  select * into c from public.chats where token_hash = public.amn_hash(p_token);
  if not found or c.status <> 'open' or c.last_at < now() - interval '90 days' then raise exception 'link expired'; end if;
  return c;
end $$;
revoke execute on function public.amn_chat_by_token(text) from public, anon, authenticated;

create or replace function public.amn_chat_send(c public.chats, p_sender text, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare n int; b text := left(trim(coalesce(p_body, '')), 2000);
begin
  if b = '' then raise exception 'empty'; end if;
  if c.status <> 'open' then raise exception 'chat closed'; end if;
  select count(*) into n from public.chat_messages where chat_id = c.id and sender = p_sender and at > now() - interval '1 hour';
  if n >= 30 then raise exception 'too many messages'; end if;
  insert into public.chat_messages(chat_id, sender, body) values (c.id, p_sender, b);
  update public.chats set last_at = now() where id = c.id;
end $$;
revoke execute on function public.amn_chat_send(public.chats, text, text) from public, anon, authenticated;

create or replace function public.amn_chat_json(c public.chats) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ref', (select ref from public.applications where id = c.application_id),
    'giver', (select coalesce(nullif(org_name, ''), nullif(full_name, ''), 'AM Network') from public.profiles where id = c.giver_id),
    'status', c.status,
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'at', m.at) order by m.id)
                            from (select * from public.chat_messages where chat_id = c.id order by id desc limit 200) m), '[]'::jsonb))
$$;
revoke execute on function public.amn_chat_json(public.chats) from public, anon, authenticated;

-- Applicant (no account, secret link).
create or replace function public.chat_view(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin return public.amn_chat_json(public.amn_chat_by_token(p_token)); end $$;
create or replace function public.chat_post(p_token text, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.chats;
begin
  c := public.amn_chat_by_token(p_token);
  perform public.amn_chat_send(c, 'applicant', p_body);
  return public.amn_chat_json(c);
end $$;
create or replace function public.chat_report(p_token text) returns void
language plpgsql security definer set search_path = public as $$
declare c public.chats;
begin c := public.amn_chat_by_token(p_token); update public.chats set reported = true where id = c.id; end $$;
grant execute on function public.chat_view(text), public.chat_post(text, text), public.chat_report(text) to anon, authenticated;

-- Giver and admin (accounts).
drop function if exists public.my_chats();
create function public.my_chats()
returns table (id uuid, application_id uuid, offer_id uuid, ref text, giver text, status text, reported boolean, last_at timestamptz, recent_from_applicant int)
language sql stable security definer set search_path = public as $$
  select c.id, c.application_id, c.offer_id, a.ref, coalesce(nullif(p.org_name, ''), p.full_name, p.email), c.status, c.reported, c.last_at,
         (select count(*)::int from public.chat_messages m where m.chat_id = c.id and m.sender = 'applicant' and m.at > now() - interval '7 days')
    from public.chats c join public.applications a on a.id = c.application_id join public.profiles p on p.id = c.giver_id
   where c.giver_id = auth.uid() or public.is_admin()
   order by c.last_at desc
$$;
create or replace function public.chat_view_my(p_chat uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.chats;
begin
  select * into c from public.chats where id = p_chat;
  if not found or not (c.giver_id = auth.uid() or public.is_admin()) then raise exception 'not allowed'; end if;
  return public.amn_chat_json(c);
end $$;
create or replace function public.chat_post_my(p_chat uuid, p_body text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.chats;
begin
  select * into c from public.chats where id = p_chat;
  if not found or not (c.giver_id = auth.uid() or public.is_admin()) then raise exception 'not allowed'; end if;
  perform public.amn_chat_send(c, case when c.giver_id = auth.uid() then 'giver' else 'admin' end, p_body);
  return public.amn_chat_json(c);
end $$;
create or replace function public.chat_close(p_chat uuid, p_open boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.chats set status = case when p_open then 'open' else 'closed' end, reported = case when p_open then false else reported end where id = p_chat;
end $$;
revoke execute on function public.my_chats(), public.chat_view_my(uuid), public.chat_post_my(uuid, text), public.chat_close(uuid, boolean), public.open_chat(uuid) from public, anon;
grant  execute on function public.my_chats(), public.chat_view_my(uuid), public.chat_post_my(uuid, text), public.chat_close(uuid, boolean), public.open_chat(uuid) to authenticated;


-- ════════════ matching-4.sql ════════════
-- AM Network — matching part 4 (30 Nov 2026): every stage of a request is written to its history
-- with a date and WHO did it (AI, admin, giver), so "verified" is never shown without saying by whom.
-- Additive and safe to re-run. Run after matching.sql, matching-2.sql and matching-3.sql.

create or replace function public.amn_role_of(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when p.role = 'admin' then 'admin'
                               when p.giver_approved or p.role = 'donor' then 'giver'
                               else p.role end
                     from public.profiles p where p.id = p_uid), 'system');
$$;
revoke all on function public.amn_role_of(uuid) from public, anon, authenticated;

create or replace function public.amn_log(p_app uuid, p_kind text, p_by text, p_extra jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.events (application_id, actor, kind, detail)
  values (p_app, auth.uid(), p_kind, jsonb_build_object('by', p_by) || coalesce(p_extra, '{}'::jsonb));
$$;
revoke all on function public.amn_log(uuid, text, text, jsonb) from public, anon, authenticated;

-- Requests: AI review finished, shown to / hidden from givers.
create or replace function public.amn_app_stage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ai_state = 'done' and old.ai_state is distinct from 'done' then
    perform public.amn_log(new.id, 'ai_reviewed', 'ai',
      jsonb_build_object('category', new.ai_review->>'category', 'zakat_fit', new.ai_review->>'zakat_fit'));
  end if;
  if new.listed is distinct from old.listed then
    perform public.amn_log(new.id, case when new.listed then 'listed' else 'unlisted' end, public.amn_role_of(auth.uid()));
  end if;
  return null;
end $$;
drop trigger if exists amn_app_stage on public.applications;
create trigger amn_app_stage after update of ai_state, listed on public.applications
  for each row execute function public.amn_app_stage();

-- Offers: a giver offers help; the admin connects; help is confirmed; the offer is closed.
create or replace function public.amn_offer_stage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.amn_log(new.application_id, 'offer', 'giver');
  elsif new.status is distinct from old.status then
    perform public.amn_log(new.application_id, 'offer_' || new.status, public.amn_role_of(auth.uid()));
  end if;
  return null;
end $$;
drop trigger if exists amn_offer_stage on public.offers;
create trigger amn_offer_stage after insert or update of status on public.offers
  for each row execute function public.amn_offer_stage();

-- Secure chat opened / closed.
create or replace function public.amn_chat_stage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.amn_log(new.application_id, 'chat_opened', public.amn_role_of(auth.uid()));
  elsif new.status = 'closed' and old.status is distinct from 'closed' then
    perform public.amn_log(new.application_id, 'chat_closed', public.amn_role_of(auth.uid()));
  end if;
  return null;
end $$;
drop trigger if exists amn_chat_stage on public.chats;
create trigger amn_chat_stage after insert or update of status on public.chats
  for each row execute function public.amn_chat_stage();


-- ════════════ matching-5.sql ════════════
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


-- ════════════ matching-6.sql ════════════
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
