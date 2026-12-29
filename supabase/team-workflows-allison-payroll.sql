-- Allison, outside payroll contractor. Safe to run after the Team Workflows tables exist.
-- Updates her row if she is already listed; does not create a second Allison.
-- Cost is $600 per month. Hours stay blank. No salary or wage fields.

insert into public.team_members (sort_order, name, email, role_title, notes, member_group)
values (
  14,
  'Allison',
  '',
  'Outside payroll contractor',
  '$600 per month. AI opportunity (later, not now): the bot could pull Tempo hours and prepare payroll, which could replace the $600/mo service.',
  'contractor'
)
on conflict (name) do update
set
  role_title = excluded.role_title,
  notes = excluded.notes,
  member_group = excluded.member_group,
  sort_order = excluded.sort_order,
  updated_at = now();

update public.team_workflows w
set
  workflow = 'Runs payroll. Every pay period someone opens Jira > Apps > Tempo > Reports > saved report ''Contractors Payroll Hours'', sets the pay-period dates, exports the PDF Summary of each contractor''s logged hours, and emails it to Allison, who completes payroll.',
  frequency = 'Every pay period',
  tools_used = 'Jira, Tempo Reports, saved report Contractors Payroll Hours, email',
  hours_per_month = '',
  ai_agent_plan = 'Agent pulls Tempo contractor hours for the pay period and prepares the payroll packet for review. Later, not now.',
  automation_readiness = 'Needs setup',
  status = 'Not started',
  is_placeholder = false,
  is_starter = false,
  updated_at = now()
from public.team_members m
where w.member_id = m.id
  and m.name = 'Allison'
  and (
    w.workflow ilike '%payroll%'
    or w.workflow ilike '%Contractors Payroll Hours%'
  );

insert into public.team_workflows (
  member_id, sort_order, workflow, frequency, tools_used, hours_per_month,
  ai_agent_plan, automation_readiness, status, is_placeholder, is_starter
)
select
  m.id,
  0,
  'Runs payroll. Every pay period someone opens Jira > Apps > Tempo > Reports > saved report ''Contractors Payroll Hours'', sets the pay-period dates, exports the PDF Summary of each contractor''s logged hours, and emails it to Allison, who completes payroll.',
  'Every pay period',
  'Jira, Tempo Reports, saved report Contractors Payroll Hours, email',
  '',
  'Agent pulls Tempo contractor hours for the pay period and prepares the payroll packet for review. Later, not now.',
  'Needs setup',
  'Not started',
  false,
  false
from public.team_members m
where m.name = 'Allison'
  and not exists (
    select 1
    from public.team_workflows existing
    where existing.member_id = m.id
      and (
        existing.workflow ilike '%payroll%'
        or existing.workflow ilike '%Contractors Payroll Hours%'
      )
  );
