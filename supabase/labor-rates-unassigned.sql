-- Unassigned Tempo time cost rate for Profitability.
-- Safe to run more than once.
-- Inserts Unassigned at $50/hr when that row is missing.
-- Does not change existing people rates or monthly overhead.
-- Run once in the Supabase SQL editor after deploy if the Unassigned row is still missing.

insert into public.labor_rates (name, hourly, position)
values (
  'Unassigned',
  50.00,
  coalesce((
    select max(position) + 1
    from public.labor_rates
    where left(name, 7) <> '__tp__:'
  ), 15)
)
on conflict (name) do nothing;

alter table public.labor_rates
  add column if not exists worker_type text not null default 'employee';

alter table public.labor_rates
  add column if not exists weekly_capacity numeric(6, 2);

alter table public.labor_rates
  add column if not exists show_on_announcements boolean not null default true;

update public.labor_rates
set
  worker_type = 'contractor',
  weekly_capacity = 0,
  show_on_announcements = false
where lower(name) = 'unassigned';
