-- AM Network, part 14 (30 December 2026): one letter asking applicants whether a short text about them
-- may be shown on amnetwork.io/family/. Run after part 13. Safe to run again; changes no request.
-- Only requests shown to givers, with an e-mail and without this consent; once per address; 70 a day at most.
begin;
alter table public.amn_notices drop constraint if exists amn_notices_kind_check;
alter table public.amn_notices add constraint amn_notices_kind_check check (kind in ('rejected','listed','connected','public_ask'));

create or replace function public.notify_claim(p_secret text, p_id uuid, p_kind text, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.applications; ok boolean; n int; rs text;
begin
  perform public.amn_svc(p_secret);
  if p_kind not in ('rejected','listed','connected','public_ask') then return jsonb_build_object('skip', 'bad_kind'); end if;
  select * into a from public.applications x where x.id = p_id for update;
  if not found then return jsonb_build_object('skip', 'not_found'); end if;
  ok := case p_kind
          when 'rejected'  then a.status = 'rejected'
          when 'listed'    then a.listed and a.status not in ('rejected','paid')
          when 'public_ask' then a.listed and a.status not in ('rejected','paid') and not a.public_consent
          else exists (select 1 from public.offers o where o.application_id = a.id and o.status in ('connected','helped'))
        end;
  if not ok then return jsonb_build_object('skip', 'state'); end if;
  if coalesce(a.email, '') !~ '^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$' then return jsonb_build_object('skip', 'no_email'); end if;
  if p_kind = 'public_ask' then
    perform pg_advisory_xact_lock(hashtext('amn_public_ask'));
    -- one letter per address, even if the person sent several requests
    if exists (select 1 from public.amn_notices s join public.applications x on x.id = s.application_id
                where s.kind = 'public_ask' and s.application_id <> a.id and lower(btrim(x.email)) = lower(btrim(a.email))) then
      return jsonb_build_object('skip', 'already'); end if;
    -- Resend (free) allows 100 e-mails a day in all; codes and receipts must still go out
    if (select count(*) from public.amn_notices s where s.kind = 'public_ask' and s.at > now() - interval '24 hours') >= 70 then
      return jsonb_build_object('skip', 'day_cap'); end if;
  end if;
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
commit;
select 'part 14 ok' as result;
