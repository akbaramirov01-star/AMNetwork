-- AM Network — statistics part 2 = "Platform, part 6: traffic sources" (1 Dec 2026).
-- Additive and safe to re-run. Run AFTER stats.sql (part 5), in Supabase → SQL Editor.
--
-- What is added: per day, a counter for (rough source, first page of the visit). The source is
-- worked out in the visitor's browser (amn-site.js) from document.referrer / utm_source and only
-- ONE word from a fixed list is sent — never the referring URL, never a query string.
-- It is sent once per visit (first page of a browser-tab session), so the totals are visits.
--
-- Access: like page_stats — RLS on, NO grants. The only ways in are
--   track_view2(path, country, lang, source)  — add one view (+ one visit source if source is given)
--   public_usage(days)                        — now also returns "sources" and "landing"

create table if not exists public.source_stats (
  day          date not null,
  source       text not null,
  landing_path text not null,
  n            int  not null default 0,
  primary key (day, source, landing_path)
);
alter table public.source_stats enable row level security;
revoke all on table public.source_stats from public, anon, authenticated;

-- Same path → section rule as track_view (stats.sql). Internal helper, not callable from the API.
create or replace function public.amn_stat_path(p_path text)
returns text
language plpgsql immutable set search_path = public as $$
declare
  v text := lower(coalesce(p_path, ''));
begin
  v := regexp_replace(v, '[?#].*$', '');
  v := regexp_replace(v, 'index\.html$', '');
  if v <> '' and right(v, 1) <> '/' then v := v || '/'; end if;
  if v not in ('/', '/today/', '/quran/', '/hadith/', '/dua/', '/tasbeeh/', '/prayer-times/', '/qibla/',
               '/calendar/', '/names/', '/zakat/', '/apply/', '/academy/', '/givers/', '/verification/',
               '/demo/', '/masjids/', '/faq/', '/live/', '/why-zakat/', '/roadmap/', '/team/', '/offline/',
               '/stats/') then
    v := 'other';
  end if;
  return v;
end $$;
revoke execute on function public.amn_stat_path(text) from public, anon, authenticated;

create or replace function public.track_view2(p_path text, p_country text, p_lang text, p_source text default null)
returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_src text := lower(coalesce(p_source, ''));
begin
  perform public.track_view(p_path, p_country, p_lang);
  if p_source is null then return; end if;
  if v_src not in ('direct', 'internal', 'google', 'bing', 'yandex', 'other_search', 'instagram', 'facebook',
                   'telegram', 'whatsapp', 'tiktok', 'youtube', 'x', 'linkedin', 'vk', 'other') then
    v_src := 'other';
  end if;
  -- abuse guard: no single (day, source, landing page) counter goes past 100 000
  insert into public.source_stats as s (day, source, landing_path, n)
  values ((now() at time zone 'utc')::date, v_src, public.amn_stat_path(p_path), 1)
  on conflict (day, source, landing_path) do update set n = least(s.n + 1, 100000);
end $$;
revoke execute on function public.track_view2(text, text, text, text) from public;
grant  execute on function public.track_view2(text, text, text, text) to anon, authenticated;

-- public_usage: every field from part 5 unchanged, plus "sources" and "landing".
create or replace function public.public_usage(p_days int default 30)
returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_days  int  := greatest(1, least(coalesce(p_days, 30), 365));
  v_today date := (now() at time zone 'utc')::date;
  v_from  date;
begin
  v_from := v_today - (v_days - 1);
  return json_build_object(
    'days_window', v_days,
    'from', v_from,
    'to', v_today,
    'total_all', (select coalesce(sum(n), 0)::bigint from page_stats),
    'total_period', (select coalesce(sum(n), 0)::bigint from page_stats where day >= v_from),
    'countries_all', (select count(distinct country)::int from page_stats where country <> 'ZZ'),
    'countries_period', (select count(distinct country)::int from page_stats where country <> 'ZZ' and day >= v_from),
    'since', (select min(day) from page_stats),
    'days', (select coalesce(json_agg(json_build_object('d', g.d::date, 'n', coalesce(x.n, 0)) order by g.d), '[]'::json)
               from generate_series(v_from, v_today, interval '1 day') as g(d)
               left join (select day, sum(n)::bigint n from page_stats where day >= v_from group by day) x
                      on x.day = g.d::date),
    'sections', (select coalesce(json_agg(json_build_object('path', path, 'n', n) order by n desc), '[]'::json)
                   from (select path, sum(n)::bigint n from page_stats where day >= v_from group by path) s),
    'countries', (select coalesce(json_agg(json_build_object('cc', country, 'n', n) order by n desc), '[]'::json)
                    from (select country, sum(n)::bigint n from page_stats where day >= v_from
                          group by country order by 2 desc limit 30) c),
    'langs', (select coalesce(json_agg(json_build_object('lang', lang, 'n', n) order by n desc), '[]'::json)
                from (select lang, sum(n)::bigint n from page_stats where day >= v_from group by lang) l),
    'sources', (select coalesce(json_agg(json_build_object('source', source, 'n', n) order by n desc), '[]'::json)
                  from (select source, sum(n)::bigint n from source_stats where day >= v_from group by source) so),
    'landing', (select coalesce(json_agg(json_build_object('path', landing_path, 'n', n) order by n desc), '[]'::json)
                  from (select landing_path, sum(n)::bigint n from source_stats where day >= v_from
                        group by landing_path order by 2 desc limit 15) lp)
  );
end $$;
revoke execute on function public.public_usage(int) from public;
grant  execute on function public.public_usage(int) to anon, authenticated;
