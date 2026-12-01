-- AM Network — our own anonymous usage statistics (1 Dec 2026).
-- Additive and safe to re-run: creates the table only if missing, replaces the two functions.
-- Run AFTER schema.sql / matching*.sql, in Supabase → SQL Editor.
--
-- What is stored: per day, a counter for (page section, country, language). Nothing else —
-- no IP address, no user id, no cookie, no user agent, no time of day, no referrer.
-- The browser sends at most one count per page per 30 minutes (amn-site.js) and skips it
-- entirely when Do Not Track or Global Privacy Control is on.
--
-- Access: the table has RLS on and NO grants for anon/authenticated. The only ways in are
--   track_view(path, country, lang)  — add one view (anon may call)
--   public_usage(days)               — read the aggregated numbers (anon may call)

create table if not exists public.page_stats (
  day     date    not null,
  path    text    not null,
  country text    not null,
  lang    text    not null,
  n       int     not null default 0,
  primary key (day, path, country, lang)
);
alter table public.page_stats enable row level security;
revoke all on table public.page_stats from public, anon, authenticated;

create or replace function public.track_view(p_path text, p_country text, p_lang text)
returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_path text := lower(coalesce(p_path, ''));
  v_cc   text := upper(coalesce(p_country, ''));
  v_lang text := lower(coalesce(p_lang, ''));
begin
  -- path → one of our sections, anything else is 'other'
  v_path := regexp_replace(v_path, '[?#].*$', '');
  v_path := regexp_replace(v_path, 'index\.html$', '');
  if v_path <> '' and right(v_path, 1) <> '/' then v_path := v_path || '/'; end if;
  if v_path not in ('/', '/today/', '/quran/', '/hadith/', '/dua/', '/tasbeeh/', '/prayer-times/', '/qibla/',
                    '/calendar/', '/names/', '/zakat/', '/apply/', '/academy/', '/givers/', '/verification/',
                    '/demo/', '/masjids/', '/faq/', '/live/', '/why-zakat/', '/roadmap/', '/team/', '/offline/',
                    '/stats/') then
    v_path := 'other';
  end if;
  if v_cc !~ '^[A-Z]{2}$' then v_cc := 'ZZ'; end if;
  if v_lang not in ('en', 'ru', 'ar', 'tj', 'id', 'tr', 'zh', 'ms', 'fr', 'de') then v_lang := 'xx'; end if;

  -- abuse guard: no single (day, section, country, language) counter goes past 100 000
  insert into public.page_stats as s (day, path, country, lang, n)
  values ((now() at time zone 'utc')::date, v_path, v_cc, v_lang, 1)
  on conflict (day, path, country, lang) do update set n = least(s.n + 1, 100000);
end $$;
revoke execute on function public.track_view(text, text, text) from public;
grant  execute on function public.track_view(text, text, text) to anon, authenticated;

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
                from (select lang, sum(n)::bigint n from page_stats where day >= v_from group by lang) l)
  );
end $$;
revoke execute on function public.public_usage(int) from public;
grant  execute on function public.public_usage(int) to anon, authenticated;
