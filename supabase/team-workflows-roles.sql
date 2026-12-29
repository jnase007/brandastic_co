-- Update Team Workflows roles from Justin's notes. Remove Clara from this page only.
-- Safe to re-run. Does not write that anyone is leaving or being replaced, except Allison's payroll-service note.

update public.team_members set role_title = 'Website development, and clarifying team roles and responsibilities (team operations)', updated_at = now() where name = 'Sandy Ortiz';
update public.team_members set role_title = 'Client relationship facilitator and point person; coordinates all client work, sets up client calls, and makes sure everyone gets their project work done', updated_at = now() where name = 'Aimee McAfee';
update public.team_members set role_title = 'Creative Manager; builds discovery and strategy for accounts, makes sure accounts are going well, ensures creative content is right and reviews it with the client; main weekly spokesperson on accounts', updated_at = now() where name in ('Stacy Williams', 'Maxwell Gilbert');
update public.team_members set role_title = 'Hands-on execution under Maxwell and Stacy: emails, social posts, channel and data work, and blog work; works a lot with Grok bots to get things done', updated_at = now() where name = 'Chloe Uyehara';
update public.team_members set role_title = 'QuickBooks / bookkeeping, working alongside the Grok bot', notes = 'QuickBooks work the bot can likely take over', updated_at = now() where name = 'Erin';
update public.team_members set role_title = 'Designer, long-tenured, strong at QA', notes = '', updated_at = now() where name = 'Megan';
update public.team_members set role_title = 'Helps Justin with sales to new clients, proposals, and RFPs; strong on client calls. Grok bot supports proposal and RFP drafting', notes = '', updated_at = now() where name = 'Melissa';
update public.team_members set role_title = 'Contractor; logs a lot of hours and uses Grok bot some. Opportunity to refine his workflow and build better reports for him', notes = '', updated_at = now() where name = 'CJ';
update public.team_members set role_title = 'Developer (hourly); works with Sandy on developing with Grok bot', notes = '', updated_at = now() where name = 'Cory';
update public.team_members set role_title = 'Contractor based in Brazil; supports Samantha (Head of Paid) on paid media for Meta and Google Ads', notes = '', updated_at = now() where name = 'Jonathan';
update public.team_members set role_title = 'Payroll, $600 per month', notes = '$600 per month. AI opportunity (later, not now): the bot could pull Tempo hours and prepare payroll, which could replace the $600/mo service.', member_group = 'contractor', updated_at = now() where name = 'Allison';

delete from public.team_members where name = 'Clara';
