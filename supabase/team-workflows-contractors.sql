-- Contractors group, Erin and Melissa as contractors, and Erin's extra monthly rows.
-- Safe to run after supabase/team-workflows.sql. Hours stay blank. No pay data.

alter table public.team_members
  add column if not exists member_group text not null default 'employee';

alter table public.team_members
  drop constraint if exists team_members_group_check;
alter table public.team_members
  add constraint team_members_group_check check (member_group in ('employee', 'contractor'));

alter table public.team_workflows
  add column if not exists is_starter boolean not null default false;

update public.team_members
set
  member_group = 'contractor',
  role_title = 'QuickBooks monthly reconciliation with P&L; invoicing; DocuSign contracts with clients',
  updated_at = now()
where name = 'Erin';

update public.team_members
set
  member_group = 'contractor',
  role_title = 'Sales / RFPs (contractor)',
  notes = 'Starter assumptions to confirm with Justin.',
  updated_at = now()
where name = 'Melissa';

insert into public.team_members (sort_order, name, email, role_title, notes, member_group)
values
  (9, 'Megan', '', 'Designer (contractor)', 'Starter assumptions to confirm with Justin.', 'contractor'),
  (10, 'Clara', 'clara@brandastic.com', 'Designer (contractor)', 'Starter assumptions to confirm with Justin.', 'contractor'),
  (11, 'CJ', '', 'AEO / SEO (contractor)', 'Starter assumptions to confirm with Justin.', 'contractor'),
  (12, 'Cory', '', 'Developer (contractor)', 'Starter assumptions to confirm with Justin.', 'contractor'),
  (13, 'Jonathan', 'jonathan@brandastic.com', 'Paid Media (contractor)', 'Starter assumptions to confirm with Justin.', 'contractor')
on conflict (name) do update
set
  role_title = excluded.role_title,
  notes = excluded.notes,
  member_group = excluded.member_group,
  email = excluded.email,
  updated_at = now();

update public.team_members set sort_order = 0, member_group = 'employee' where name = 'Justin Nassie';
update public.team_members set sort_order = 1, member_group = 'employee' where name = 'Samantha O''Leary';
update public.team_members set sort_order = 2, member_group = 'employee' where name = 'Sandy Ortiz';
update public.team_members set sort_order = 3, member_group = 'employee' where name = 'Aimee McAfee';
update public.team_members set sort_order = 4, member_group = 'employee' where name = 'Stacy Williams';
update public.team_members set sort_order = 5, member_group = 'employee' where name = 'Maxwell Gilbert';
update public.team_members set sort_order = 6, member_group = 'employee' where name = 'Chloe Uyehara';
update public.team_members set sort_order = 7 where name = 'Erin';
update public.team_members set sort_order = 8 where name = 'Megan';
update public.team_members set sort_order = 9 where name = 'Clara';
update public.team_members set sort_order = 10 where name = 'Melissa';
update public.team_members set sort_order = 11 where name = 'CJ';
update public.team_members set sort_order = 12 where name = 'Cory';
update public.team_members set sort_order = 13 where name = 'Jonathan';

insert into public.team_workflows (
  member_id, sort_order, workflow, frequency, tools_used, hours_per_month,
  ai_agent_plan, automation_readiness, status, is_placeholder, is_starter
)
select m.id, v.sort_order, v.workflow, v.frequency, v.tools_used, '',
  v.ai_agent_plan, v.automation_readiness, v.status, false, v.is_starter
from public.team_members m
join (
  values
    (
      'Erin', 6,
      'Monthly P&L review',
      'Monthly',
      'QuickBooks, bank statements, credit card statements',
      'Agent ties all accounts to statements, drafts the monthly P&L with variance notes vs prior month for Erin/Justin review.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Erin', 7,
      'Monthly retainer invoice check',
      'Monthly, by the 1st',
      'brand_care_roster, QuickBooks',
      'Agent compares the retainer roster (brand_care_roster) against QuickBooks every month, flags any retainer client without a sent invoice, and drafts the missing invoice for Erin''s approval.',
      'Ready now',
      'Not started',
      false
    ),
    (
      'Megan', 0,
      'Designer work',
      '',
      '',
      'Agent drafts design options from the brief for Megan to review and finish. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    ),
    (
      'Clara', 0,
      'Designer work',
      '',
      '',
      'Agent drafts design options from the brief for Clara to review and finish. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    ),
    (
      'Melissa', 1,
      'Sales work',
      '',
      '',
      'Agent drafts sales follow-ups for Melissa to review before anything goes out. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    ),
    (
      'CJ', 0,
      'AEO / SEO work',
      '',
      '',
      'Agent drafts AEO and SEO notes from current pages for CJ to review. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    ),
    (
      'Cory', 0,
      'Development work',
      '',
      '',
      'Agent drafts implementation notes and a checklist for Cory to review. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    ),
    (
      'Jonathan', 0,
      'Paid Media work',
      '',
      '',
      'Agent drafts paid media notes from current campaigns for Jonathan to review. Starter assumption to confirm with Justin.',
      'Needs setup',
      'Starter assumption — confirm with Justin',
      true
    )
) as v(member_name, sort_order, workflow, frequency, tools_used, ai_agent_plan, automation_readiness, status, is_starter)
  on m.name = v.member_name
where not exists (
  select 1
  from public.team_workflows existing
  where existing.member_id = m.id
    and existing.workflow = v.workflow
);
