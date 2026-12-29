-- Visitor totals. Only running totals are kept: how many browsers did each thing on each day (Toronto time).
-- No names, no ids, no addresses.
create table if not exists public.visit_counts (
  day    date    not null,
  kind   text    not null, -- new, back: a browser's first visit of the day. player: its first game of the day. play: its first go at one game that day
  detail text    not null default '', -- where a visit came from, or which game
  n      integer not null default 0,
  primary key (day, kind, detail)
);
alter table public.visit_counts enable row level security; -- no policies: nobody can read or write it directly
revoke all on public.visit_counts from public, anon, authenticated;

create or replace function public.count_visit(p_kind text, p_detail text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(case
      when p_kind in ('new', 'back') then p_detail in ('tiktok', 'instagram', 'friend', 'search', 'other', 'direct')
      when p_kind = 'player' then p_detail = ''
      when p_kind = 'play' then p_detail in ('haul', 'shift', 'plate', 'dyno', 'listen') end, false) then
    raise exception 'not a real event' using errcode = '22023';
  end if;
  insert into public.visit_counts as c (day, kind, detail, n) values ((now() at time zone 'America/Toronto')::date, p_kind, p_detail, 1)
  on conflict (day, kind, detail) do update set n = c.n + 1;
end $$;
revoke all on function public.count_visit(text, text) from public, authenticated;
grant execute on function public.count_visit(text, text) to anon;

-- The numbers, one row a day, for the owner's dashboard only: this schema is not reachable from the website.
create schema if not exists stats;
revoke all on schema stats from public, anon, authenticated;
create or replace view stats.daily with (security_invoker = true) as
select v.day,
  coalesce(sum(n) filter (where kind in ('new', 'back')), 0) as visitors,
  coalesce(sum(n) filter (where kind = 'new'), 0) as new_visitors,
  coalesce(sum(n) filter (where kind = 'back'), 0) as came_back,
  coalesce(sum(n) filter (where kind = 'player'), 0) as players,
  coalesce(sum(n) filter (where kind = 'play'), 0) as games_started,
  (select coalesce(sum(s.n), 0) from public.score_counts s where date '2026-12-27' + s.day = v.day) as daily_games_finished,
  coalesce(sum(n) filter (where kind in ('new', 'back') and detail = 'tiktok'), 0) as from_tiktok,
  coalesce(sum(n) filter (where kind in ('new', 'back') and detail = 'instagram'), 0) as from_instagram,
  coalesce(sum(n) filter (where kind in ('new', 'back') and detail = 'friend'), 0) as from_friend_links,
  coalesce(sum(n) filter (where kind in ('new', 'back') and detail in ('search', 'other')), 0) as from_other_sites,
  coalesce(sum(n) filter (where kind in ('new', 'back') and detail = 'direct'), 0) as typed_or_unknown
from public.visit_counts v group by v.day order by v.day desc;
