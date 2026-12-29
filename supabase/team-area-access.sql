-- Team-area data is limited to Justin and Sandy.
-- Announcements keep a birthday/start-date view without hourly costs.

drop policy if exists "Team can view labor rates" on public.labor_rates;
drop policy if exists "Team can insert labor rates" on public.labor_rates;
drop policy if exists "Team can update labor rates" on public.labor_rates;
drop policy if exists "Team can delete labor rates" on public.labor_rates;
drop policy if exists "Justin and Sandy can read labor rates" on public.labor_rates;
drop policy if exists "Justin and Sandy can write labor rates" on public.labor_rates;

create policy "Justin and Sandy can read labor rates"
  on public.labor_rates
  for select
  to authenticated
  using (public.is_justin_or_sandy());

create policy "Justin and Sandy can write labor rates"
  on public.labor_rates
  for all
  to authenticated
  using (public.is_justin_or_sandy())
  with check (public.is_justin_or_sandy());

create or replace view public.labor_announcement_people
with (security_invoker = false) as
select
  id,
  name,
  birthday,
  start_date,
  show_on_announcements
from public.labor_rates
where name not like '\_\_tp\_\_:%' escape '\';

revoke all on public.labor_announcement_people from anon, public;
grant select on public.labor_announcement_people to authenticated;

drop policy if exists "Authenticated users can read" on public.working_not_working;
drop policy if exists "Authenticated users can insert" on public.working_not_working;
drop policy if exists "Authenticated users can update" on public.working_not_working;
drop policy if exists "Admins can delete" on public.working_not_working;
drop policy if exists "Justin and Sandy can read working notes" on public.working_not_working;
drop policy if exists "Justin and Sandy can write working notes" on public.working_not_working;

create policy "Justin and Sandy can read working notes"
  on public.working_not_working
  for select
  to authenticated
  using (public.is_justin_or_sandy());

create policy "Justin and Sandy can write working notes"
  on public.working_not_working
  for all
  to authenticated
  using (public.is_justin_or_sandy())
  with check (public.is_justin_or_sandy());
