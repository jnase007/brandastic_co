-- Team Workflows & AI Agents. Owner-only planning data for Justin and Sandy.
-- Same access rule as planner_people: public.is_justin_or_sandy().
-- Hours stay blank until known. No pay or salary columns.

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  name text not null,
  email text not null default '',
  role_title text not null default '',
  notes text not null default '',
  member_group text not null default 'employee',
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_members_name_unique unique (name),
  constraint team_members_group_check check (member_group in ('employee', 'contractor'))
);

create table if not exists public.team_workflows (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.team_members(id) on delete cascade,
  sort_order integer not null default 0,
  workflow text not null default '',
  frequency text not null default '',
  tools_used text not null default '',
  hours_per_month text not null default '',
  ai_agent_plan text not null default '',
  automation_readiness text not null default '',
  status text not null default '',
  is_placeholder boolean not null default false,
  is_starter boolean not null default false,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_workflows_readiness_check check (
    automation_readiness in ('', 'Ready now', 'Needs setup', 'Keep human', 'In progress')
  )
);

create index if not exists team_members_sort_order_idx
  on public.team_members (sort_order, created_at);

create index if not exists team_workflows_member_sort_idx
  on public.team_workflows (member_id, sort_order, created_at);

alter table public.team_members enable row level security;
alter table public.team_workflows enable row level security;

revoke all on public.team_members from anon, public;
revoke all on public.team_workflows from anon, public;
grant select, insert, update, delete on public.team_members to authenticated;
grant select, insert, update, delete on public.team_workflows to authenticated;

drop policy if exists "Justin and Sandy can read team members" on public.team_members;
create policy "Justin and Sandy can read team members"
  on public.team_members
  for select
  to authenticated
  using (public.is_justin_or_sandy());

drop policy if exists "Justin and Sandy can write team members" on public.team_members;
create policy "Justin and Sandy can write team members"
  on public.team_members
  for all
  to authenticated
  using (public.is_justin_or_sandy())
  with check (public.is_justin_or_sandy());

drop policy if exists "Justin and Sandy can read team workflows" on public.team_workflows;
create policy "Justin and Sandy can read team workflows"
  on public.team_workflows
  for select
  to authenticated
  using (public.is_justin_or_sandy());

drop policy if exists "Justin and Sandy can write team workflows" on public.team_workflows;
create policy "Justin and Sandy can write team workflows"
  on public.team_workflows
  for all
  to authenticated
  using (public.is_justin_or_sandy())
  with check (public.is_justin_or_sandy());

insert into public.team_members (sort_order, name, email, role_title, notes)
values
  (0, 'Erin', 'erin@brandastic.com', 'Bookkeeping and admin', ''),
  (1, 'Justin Nassie', 'justin@brandastic.com', 'President and Founder', ''),
  (2, 'Samantha O''Leary', 'samantha@brandastic.com', 'Head of Paid', ''),
  (3, 'Sandy Ortiz', 'sandy@brandastic.com', 'Billing and client payments', 'Owner-only finance access'),
  (4, 'Aimee McAfee', 'aimee.mcafee@brandastic.com', 'RFP kit runner', ''),
  (5, 'Melissa', 'melissa@brandastic.com', 'RFP setup', ''),
  (6, 'Stacy Williams', '', 'Team member', ''),
  (7, 'Maxwell Gilbert', 'maxwell.gilbert@brandastic.com', 'Team member', ''),
  (8, 'Chloe Uyehara', '', 'Team member', '')
on conflict (name) do nothing;

insert into public.team_workflows (
  member_id, sort_order, workflow, frequency, tools_used, hours_per_month,
  ai_agent_plan, automation_readiness, status, is_placeholder
)
select m.id, v.sort_order, v.workflow, v.frequency, v.tools_used, '',
  v.ai_agent_plan, v.automation_readiness, v.status, v.is_placeholder
from public.team_members m
join (
  values
    (
      'Erin', 0,
      'QuickBooks bookkeeping and monthly bank/credit card reconciliation',
      'Monthly',
      'QuickBooks, bank statements, credit card statements',
      'Agent pulls statements monthly and ties every account to QuickBooks, flags exceptions for human review (already proven for Nov 2026: all 7 accounts tied).',
      'Ready now',
      'Not started',
      false
    ),
    (
      'Erin', 1,
      'Makes sure all client invoices go out every month',
      'Monthly, by the 1st',
      'QuickBooks, retainer client list',
      'Agent checks every retainer client has an invoice by the 1st and drafts missing ones for approval.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Erin', 2,
      'Prepares and sends DocuSign contracts for new clients and sends their first invoices',
      'When a new client signs',
      'DocuSign, contract template, QuickBooks, info@brandastic.com',
      'Agent fills contract template, sends via DocuSign (working as of Dec 29, 2026 from info@brandastic.com) and creates the first invoice after signature.',
      'Ready now',
      'Not started',
      false
    ),
    (
      'Erin', 3,
      'Follows up with inbound leads',
      'When a new lead comes in',
      'Email, booking link, lead log',
      'Agent replies to new leads within 5 minutes with a drafted personalized follow-up for approval and a booking link, logs them.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Erin', 4,
      'Answers the office phone and routes callers',
      'Daily, during office hours',
      'Office phone',
      'AI voice receptionist answers, routes, takes messages, books calls.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Erin', 5,
      'RFP step 3: reviews RFPs and gets insurance certificates etc.',
      'When an RFP is in progress',
      'RFP files, Google Drive, insurance certificates',
      'Agent assembles RFP compliance checklist and pulls certificates from Drive.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Justin Nassie', 0,
      'Sales',
      'Ongoing',
      'Leads, deals, email, calls',
      'Agent drafts sales follow-ups and next-step notes for Justin to review before anything goes out.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Justin Nassie', 1,
      'Proposals',
      'When a deal needs a proposal',
      'Proposal templates, pricing notes',
      'Agent drafts a proposal from the approved template and deal notes for Justin to edit and send.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Justin Nassie', 2,
      'Strategy',
      'Ongoing',
      'Strategy docs, campaign notes',
      'Agent summarizes open strategy work and drafts options; Justin keeps the decisions.',
      'Keep human',
      'Not started',
      false
    ),
    (
      'Justin Nassie', 3,
      'Signs and preps final RFP docs (RFP step 4)',
      'When an RFP reaches final docs',
      'RFP files, signature',
      'Agent preps the final packet and checklist; Justin still signs.',
      'Keep human',
      'Not started',
      false
    ),
    (
      'Samantha O''Leary', 0,
      'Google Ads management and audits',
      'Ongoing, plus audits',
      'Google Ads',
      'Agent pulls Google Ads performance, flags wasted spend, and drafts audit notes for Samantha to approve.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Samantha O''Leary', 1,
      'Meta ads management and audits',
      'Ongoing, plus audits',
      'Meta Ads',
      'Agent pulls Meta Ads performance, flags issues, and drafts audit notes for Samantha to approve.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Sandy Ortiz', 0,
      'Billing and client payments',
      'Ongoing',
      'Billing records, payment records',
      'Agent lists unpaid invoices and drafts payment follow-ups for Sandy to approve. Finance access stays owner-only.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Sandy Ortiz', 1,
      'Sets up RFPs',
      'When a new RFP starts',
      'RFP files, RFP tracker',
      'Agent creates the RFP tracker row and folder checklist from the intake details for Sandy to confirm.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Aimee McAfee', 0,
      'RFP step 1: downloads RFPs and files',
      'When a new RFP arrives',
      'RFP portals, file storage',
      'Agent downloads the RFP packet and files it in the RFP folder, then flags anything missing.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Aimee McAfee', 1,
      'RFP kit runner',
      'When an RFP kit is needed',
      'RFP kit files',
      'Agent assembles the RFP kit from the current checklist and files, then asks Aimee to confirm it is complete.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Melissa', 0,
      'RFP step 2: sets up RFP from past RFPs',
      'When an RFP moves to setup',
      'Past RFPs, RFP files',
      'Agent copies the closest past RFP setup and lists the fields that still need a person to fill.',
      'Needs setup',
      'Not started',
      false
    ),
    (
      'Stacy Williams', 0,
      'To fill in with Justin',
      '',
      '',
      'To fill in with Justin',
      '',
      'To fill in with Justin',
      true
    ),
    (
      'Maxwell Gilbert', 0,
      'To fill in with Justin',
      '',
      '',
      'To fill in with Justin',
      '',
      'To fill in with Justin',
      true
    ),
    (
      'Chloe Uyehara', 0,
      'To fill in with Justin',
      '',
      '',
      'To fill in with Justin',
      '',
      'To fill in with Justin',
      true
    )
) as v(member_name, sort_order, workflow, frequency, tools_used, ai_agent_plan, automation_readiness, status, is_placeholder)
  on m.name = v.member_name
where not exists (
  select 1
  from public.team_workflows existing
  where existing.member_id = m.id
    and existing.workflow = v.workflow
);
