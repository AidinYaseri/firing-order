-- Daily averages. Only totals are kept: how many people got each score, in each game, on each day.
-- No names, no player ids, no addresses.
create table if not exists public.score_counts (
  day   integer not null,
  game  text    not null,
  score integer not null,
  n     integer not null default 0,
  primary key (day, game, score)
);
alter table public.score_counts enable row level security; -- no policies: nobody can read or write it directly
revoke all on public.score_counts from public, anon, authenticated;

-- Adds a finished daily score (p_add) and returns how it compares: {n, avg, beat}.
create or replace function public.daily_score(p_game text, p_day integer, p_score integer, p_add boolean default false)
returns json language plpgsql security definer set search_path = '' as $$
declare
  v_today integer := (now() at time zone 'utc')::date - date '2026-12-27'; -- day 1 is 2026-12-28
  v_n bigint; v_avg numeric; v_worse bigint;
begin
  if p_day is null or p_score is null or not coalesce(case p_game
      when 'haul'   then p_score between 0 and 500 and p_score % 25 = 0
      when 'shift'  then p_score between 0 and 5000
      when 'plate'  then p_score between 1 and 7
      when 'dyno'   then p_score between 0 and 8
      when 'listen' then p_score between 0 and 15 end, false) then
    raise exception 'not a real score' using errcode = '22023';
  end if;
  if p_add and p_day between v_today - 1 and v_today + 1 then -- somewhere on Earth it is that day
    insert into public.score_counts as c (day, game, score, n) values (p_day, p_game, p_score, 1)
    on conflict (day, game, score) do update set n = c.n + 1;
  end if;
  select sum(c.n), sum(c.n::bigint * c.score)::numeric / nullif(sum(c.n), 0),
         sum(c.n) filter (where case when p_game = 'plate' then c.score > p_score else c.score < p_score end)
    into v_n, v_avg, v_worse from public.score_counts c where c.day = p_day and c.game = p_game;
  return json_build_object('n', coalesce(v_n, 0), 'avg', round(v_avg, 2),
    'beat', case when v_n > 1 then round(100.0 * coalesce(v_worse, 0) / (v_n - 1)) end); -- share of the other players
end $$;
revoke all on function public.daily_score(text, integer, integer, boolean) from public, authenticated;
grant execute on function public.daily_score(text, integer, integer, boolean) to anon;
