-- Selling to AI agents workstreams. Same Justin+Sandy rule as team_workflows.

alter table public.team_workflows
  drop constraint if exists team_workflows_readiness_check;
alter table public.team_workflows
  add constraint team_workflows_readiness_check check (
    automation_readiness in ('', 'Ready now', 'Needs setup', 'Keep human', 'In progress')
  );

create table if not exists public.team_ai_workstreams (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 0,
  title text not null default '',
  owner text not null default '',
  ai_agent_plan text not null default '',
  readiness text not null default '',
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_ai_workstreams_title_unique unique (title),
  constraint team_ai_workstreams_readiness_check check (
    readiness in ('', 'Ready now', 'Needs setup', 'Keep human', 'In progress')
  )
);

create index if not exists team_ai_workstreams_sort_idx
  on public.team_ai_workstreams (sort_order, created_at);

alter table public.team_ai_workstreams enable row level security;

revoke all on public.team_ai_workstreams from anon, public;
grant select, insert, update, delete on public.team_ai_workstreams to authenticated;

drop policy if exists "Justin and Sandy can read AI workstreams" on public.team_ai_workstreams;
create policy "Justin and Sandy can read AI workstreams"
  on public.team_ai_workstreams
  for select
  to authenticated
  using (public.is_justin_or_sandy());

drop policy if exists "Justin and Sandy can write AI workstreams" on public.team_ai_workstreams;
create policy "Justin and Sandy can write AI workstreams"
  on public.team_ai_workstreams
  for all
  to authenticated
  using (public.is_justin_or_sandy())
  with check (public.is_justin_or_sandy());

insert into public.team_ai_workstreams (sort_order, title, owner, ai_agent_plan, readiness)
values
  (0, 'Get named in AI answers', 'CJ, AEO/SEO', 'AEO content, get onto best school / senior living marketing agency lists and directories (Clutch etc.) that models cite.', 'In progress'),
  (1, 'Agent-readable site', 'Cory, developer + CJ', 'Plain-text pricing (retainers $3,500 to $20,000+ a month), case-study numbers as text, llms.txt, structured data.', 'Needs setup'),
  (2, 'Agent-actionable', 'Cory', 'Simple way for an AI agent to book a strategy call or request an audit; later a small MCP connector AI assistants can call.', 'Needs setup'),
  (3, 'Measure', 'CJ', 'Monthly AI-visibility tracking of whether ChatGPT, Gemini and Google AI answers recommend Brandastic for school and senior-living searches. Ready now with OpenSEO.', 'Ready now')
on conflict (title) do update
set
  owner = excluded.owner,
  ai_agent_plan = excluded.ai_agent_plan,
  readiness = excluded.readiness,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.team_workflows (
  member_id, sort_order, workflow, frequency, tools_used, hours_per_month,
  ai_agent_plan, automation_readiness, status, is_placeholder, is_starter
)
select m.id, v.sort_order, v.workflow, v.frequency, v.tools_used, '',
  v.ai_agent_plan, v.automation_readiness, v.status, false, false
from public.team_members m
join (
  values
    (
      'CJ', 1,
      'Get named in AI answers',
      'Ongoing',
      'AEO content, Clutch and other directories',
      'AEO content, get onto best school / senior living marketing agency lists and directories (Clutch etc.) that models cite.',
      'In progress',
      'In progress'
    ),
    (
      'CJ', 2,
      'Agent-readable site',
      'Ongoing',
      'brandastic.com, llms.txt, structured data',
      'Plain-text pricing (retainers $3,500 to $20,000+ a month), case-study numbers as text, llms.txt, structured data.',
      'Needs setup',
      'Not started'
    ),
    (
      'CJ', 3,
      'Measure AI visibility',
      'Monthly',
      'OpenSEO',
      'Monthly AI-visibility tracking of whether ChatGPT, Gemini and Google AI answers recommend Brandastic for school and senior-living searches.',
      'Ready now',
      'Not started'
    ),
    (
      'Cory', 1,
      'Agent-readable site',
      'Ongoing',
      'brandastic.com, llms.txt, structured data',
      'Plain-text pricing (retainers $3,500 to $20,000+ a month), case-study numbers as text, llms.txt, structured data.',
      'Needs setup',
      'Not started'
    ),
    (
      'Cory', 2,
      'Agent-actionable booking and audit requests',
      'Ongoing',
      'Website forms, later a small MCP connector',
      'Simple way for an AI agent to book a strategy call or request an audit; later a small MCP connector AI assistants can call.',
      'Needs setup',
      'Not started'
    )
) as v(member_name, sort_order, workflow, frequency, tools_used, ai_agent_plan, automation_readiness, status)
  on m.name = v.member_name
where not exists (
  select 1
  from public.team_workflows existing
  where existing.member_id = m.id
    and existing.workflow = v.workflow
);
