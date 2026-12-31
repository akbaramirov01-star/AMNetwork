-- AM Network, part 15 (1 January 2027): "Block" for spam. Run after part 14. Safe to run again.
--
--  The admin blocks the contact of one request. From then on a new request with the same e-mail or the
--  same phone number is not saved: the form answers as it does for a second request, no letter goes out,
--  and the attempt is only counted. The open requests of that contact are rejected without a letter.
--  A finished request (paid) is never touched. Unblocking is one tap; it does not reopen old requests.
--
--  We store hashes of the e-mail and the phone, plus a shortened label for the admin ("ak•••@gmail.com"),
--  not the contacts themselves. Another person on the same network or phone model is NOT blocked: the
--  cabinet only shows the admin a warning there.
begin;

create table if not exists public.amn_blocks (
  id         uuid primary key default gen_random_uuid(),
  ref        text,
  label      text not null default '',
  email_hash text,
  phone_hash text,
  dev_hash   text,
  attempts   int not null default 0,
  last_try   timestamptz,
  created_at timestamptz not null default now(),
  check (email_hash is not null or phone_hash is not null)
);
create unique index if not exists amn_blocks_pair on public.amn_blocks(coalesce(email_hash, ''), coalesce(phone_hash, ''));
create index if not exists amn_blocks_phone on public.amn_blocks(phone_hash);
alter table public.amn_blocks enable row level security;       -- no policies, no grants: only the functions below
revoke all on public.amn_blocks from public, anon, authenticated;

create or replace function public.amn_block_key(p_kind text, p_norm text) returns text
language sql immutable set search_path = public as $$
  select case when p_norm is not null then public.amn_hash('amn-block:' || p_kind || ':' || p_norm) end
$$;
revoke all on function public.amn_block_key(text, text) from public, anon, authenticated;

-- Is this contact blocked? Counts the attempt.
create or replace function public.amn_block_hit(p_email text, p_phone text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.amn_blocks b set attempts = b.attempts + 1, last_try = now()
   where b.email_hash = public.amn_block_key('e', p_email) or b.phone_hash = public.amn_block_key('p', p_phone);
  return found;
end $$;
revoke all on function public.amn_block_hit(text, text) from public, anon, authenticated;

-- ── admin: block, unblock, list ──
create or replace function public.admin_block(p_app uuid) returns int
language plpgsql security definer set search_path = public as $$
declare a public.applications; eh text; ph text; lb text; n int;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select * into a from public.applications x where x.id = p_app;
  if not found then raise exception 'not found'; end if;
  if a.email_norm is null and a.phone_norm is null then raise exception 'no_contact'; end if;
  -- never the admin's own address (a test request must not lock the project out)
  if exists (select 1 from public.profiles p where p.role = 'admin' and public.amn_email_norm(p.email) = a.email_norm) then
    raise exception 'own_contact';
  end if;
  perform pg_advisory_xact_lock(717171);
  eh := public.amn_block_key('e', a.email_norm); ph := public.amn_block_key('p', a.phone_norm);
  lb := concat_ws(' · ',
    case when a.email_norm is not null then left(split_part(a.email_norm, '@', 1), 2) || '•••@' || split_part(a.email_norm, '@', 2) end,
    case when a.phone_norm is not null then '+' || left(a.phone_norm, 3) || '•••' || right(a.phone_norm, 2) end);
  insert into public.amn_blocks (ref, label, email_hash, phone_hash, dev_hash)
  values (a.ref, lb, eh, ph, (select o.dev_hash from public.amn_app_origin o where o.application_id = a.id))
  on conflict (coalesce(email_hash, ''), coalesce(phone_hash, '')) do nothing;
  update public.applications x set status = 'rejected', listed = false
   where ((a.email_norm is not null and x.email_norm = a.email_norm) or (a.phone_norm is not null and x.phone_norm = a.phone_norm))
     and x.status not in ('rejected', 'paid');
  get diagnostics n = row_count;
  update public.applications x set public_on = false
   where ((a.email_norm is not null and x.email_norm = a.email_norm) or (a.phone_norm is not null and x.phone_norm = a.phone_norm))
     and x.public_on;
  perform public.amn_log(a.id, 'blocked', 'admin');
  return n;
end $$;
revoke execute on function public.admin_block(uuid) from public, anon;
grant  execute on function public.admin_block(uuid) to authenticated;

create or replace function public.admin_unblock(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare b public.amn_blocks;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select * into b from public.amn_blocks x where x.id = p_id;
  if not found then return false; end if;
  -- every row that shares this e-mail or phone, so the person is really free again
  delete from public.amn_blocks x where x.id = b.id or x.email_hash = b.email_hash or x.phone_hash = b.phone_hash;
  perform public.amn_log(a.id, 'unblocked', 'admin') from public.applications a where a.ref = b.ref;
  return true;
end $$;
revoke execute on function public.admin_unblock(uuid) from public, anon;
grant  execute on function public.admin_unblock(uuid) to authenticated;

-- apps = requests of this contact; same_device = other people's requests sent from the same device (a hint only)
drop function if exists public.admin_blocks();
create function public.admin_blocks()
returns table (id uuid, ref text, label text, attempts int, last_try timestamptz, created_at timestamptz, apps uuid[], same_device uuid[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
  with k as (select a.id, public.amn_block_key('e', a.email_norm) eh, public.amn_block_key('p', a.phone_norm) ph from public.applications a),
       m as (select b.id bid, array_agg(k.id) ids from public.amn_blocks b join k on k.eh = b.email_hash or k.ph = b.phone_hash group by b.id)
  select b.id, b.ref, b.label, b.attempts, b.last_try, b.created_at, coalesce(m.ids, '{}'),
         coalesce((select array_agg(o.application_id) from public.amn_app_origin o
                    where o.dev_hash = b.dev_hash and not (o.application_id = any(coalesce(m.ids, '{}')))
                      and o.created_at > b.created_at - interval '30 days'), '{}')
    from public.amn_blocks b left join m on m.bid = b.id order by b.created_at desc;
end $$;
revoke execute on function public.admin_blocks() from public, anon;
grant  execute on function public.admin_blocks() to authenticated;

-- ── requests typed in the cabinet by a signed-in person ── (after amn_app_norm by name: it needs its values)
create or replace function public.amn_app_norm_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('amn.svc', true), '') = '1' or auth.uid() is null or public.is_admin() then return new; end if;
  if exists (select 1 from public.amn_blocks b
              where b.email_hash = public.amn_block_key('e', new.email_norm) or b.phone_hash = public.amn_block_key('p', new.phone_norm)
                 or b.email_hash = (select public.amn_block_key('e', public.amn_email_norm(p.email)) from public.profiles p where p.id = auth.uid())) then
    raise exception 'duplicate_contact';
  end if;
  return new;
end $$;
revoke all on function public.amn_app_norm_block() from public, anon, authenticated;
drop trigger if exists amn_app_norm_block on public.applications;
create trigger amn_app_norm_block before insert on public.applications
  for each row execute function public.amn_app_norm_block();

-- ── intake v10 = intake v9 (matching-9.sql) + the check for a blocked contact ──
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
  ph := nullif(left(regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  if ph is not null and char_length(regexp_replace(ph, '\D', '', 'g')) < 7 then ph := null; end if;
  pn := public.amn_phone_norm(ph);

  -- a contact the admin blocked: nothing is saved, no reference and no e-mail goes out (part 15)
  if public.amn_block_hit(en, pn) then
    return query select null::uuid, null::text, 'duplicate_contact'::text; return;
  end if;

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

-- ───────────── a person deletes their own account (required by the app stores) ─────────────
-- Removes the login, the profile, offers, chats, notes and the requests this account entered itself.
-- A request that already has a payout stays in the open report, without name, contacts, address and story.
-- (the author of a request may never change, except to "nobody" while the author's own account is being deleted)
create or replace function public.amn_app_before()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.created_by := auth.uid(); new.status := 'new'; new.assigned_to := null;
      new.need_score := null; new.admin_note := null;
    end if;
    return new;
  end if;
  new.updated_at := now();
  new.ref := old.ref; new.created_by := case when current_setting('amn.del', true) = old.created_by::text then null else old.created_by end; new.created_at := old.created_at;
  if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null then
    if not exists (select 1 from public.profiles where id = new.assigned_to and role in ('verifier','admin')) then
      raise exception 'assignee must be a verifier';
    end if;
    if new.assigned_to = old.created_by and not exists (select 1 from public.profiles where id = new.assigned_to and role = 'admin') then
      raise exception 'the person who brought the family cannot verify it';
    end if;
    if new.status = 'new' then new.status := 'assigned'; end if;
  end if;
  -- 24 Nov 2026: givers verify requests themselves, so approval needs either a check recommending
  -- help or a giver who has been connected with the applicant.
  if new.status = 'approved' and old.status <> 'approved'
     and not exists (select 1 from public.verifications v where v.application_id = new.id and v.recommendation = 'approve')
     and not exists (select 1 from public.offers o where o.application_id = new.id and o.status in ('connected','helped')) then
    raise exception 'approval needs a check recommending help or a connected giver';
  end if;
  if new.status = 'paid' and old.status <> 'paid' and coalesce(current_setting('amn.internal', true), '') <> '1' then
    raise exception 'status "paid" is set only by recording a payout';
  end if;
  return new;
end $function$;

create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'sign in first'; end if;
  if exists (select 1 from public.profiles p where p.id = u and p.role = 'admin') then raise exception 'admin_account'; end if;
  if exists (select 1 from public.verifications v where v.verifier_id = u) then raise exception 'has_checks'; end if;
  perform set_config('amn.del', u::text, true);
  delete from public.applications a where a.created_by = u
     and not exists (select 1 from public.payouts p where p.application_id = a.id);
  update public.applications a set created_by = null, full_name = '——', phone = null, email = null, address = null, situation = null,
         answers = null, helper_name = null, admin_note = null, ai_review = null, story_tr = '{}'::jsonb, public_text = '{}'::jsonb,
         show_first_name = false, contact_consent = false, listed = false
   where a.created_by = u;
  delete from auth.users where id = u;
  perform set_config('amn.del', '', true);   -- the profile and everything that hangs on it goes with it
  return true;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant  execute on function public.delete_my_account() to authenticated;

commit;
notify pgrst, 'reload schema';
select 'part 15 ok' as result;
