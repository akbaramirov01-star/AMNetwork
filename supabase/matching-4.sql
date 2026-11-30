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
