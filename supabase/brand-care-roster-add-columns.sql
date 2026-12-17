-- Brand Care roster: Jira Project ID, Allocated Hours, Billable Rate, Renewal Date.
-- Run this in the Supabase SQL Editor before using the new columns.
--
-- Adds renewal, allocated, and rate (and jira, if it is not already there).
-- Then fills those four fields on rows that already exist, matching client name
-- to the verified sheet values in src/lib/brandCareSeed.js.
--
-- Missing clients are not inserted, and every other column is left alone.
-- A client removed in Supabase (for example Paragon Dental) stays removed.
-- Edits to services, hours, roles, Monday notes, or the client name stay as they are.
-- Running this again resets these four fields on a matching client to the sheet values.

alter table public.brand_care_roster
  add column if not exists renewal text not null default '',
  add column if not exists allocated text not null default '',
  add column if not exists rate text not null default '',
  add column if not exists jira text not null default '';

update public.brand_care_roster as roster
set
  renewal = seed.renewal,
  jira = seed.jira,
  allocated = seed.allocated,
  rate = seed.rate
from (
  values
    ('Adopt-A-Hwy'::text, '4/1/2027'::text, '10388'::text, '33'::text, '$175'::text),
    ('American Tri-Star Insurance', '12/3/2026', '12638', '25', '$180'),
    ('Brandastic', 'MTM', '10251', '170', ''),
    ('CalOps', '6/10/2027', '10445', '120', '$150'),
    ('Crummack Huseby', '11/4/2026', '12341', '20', '$175'),
    ('Dhar Mann', '3/1/2027', '13269', '34', '$174'),
    ('Dental Smart Solutions', '7/8/2027', '10038', '60', '$130'),
    ('DEFY (Strategic Retail Partners)', '10/1/2027', '10922', '50', '$175'),
    ('Friar Tux', '4/10/2027', '10047', '55', '$153'),
    ('Grand Slam Tennis', '2/1/2027', '14103', '10', '$175'),
    ('Heart Christian Academy', '11/21/2026', '12308', '30', '$175'),
    ('IPA 1031', 'MTM', '10106', '9', '$289'),
    ('JB White DDS', '8/1/2027', '14035', '20', '$175'),
    ('LabTech Supply', '4/7/2027', '10584', '35', '$175'),
    ('Mono B Clothing', 'MTM', '10404', '28', '$179'),
    ('Morehouse Foods', '3/1/2027', '12836', '35', '$179'),
    ('Nordic Sauna PPC', '4/3/2027', '13370', '10', '$175'),
    ('Nordic Sauna SEO', '4/3/2027', '13369', '10', '$175'),
    ('Paragon Dental', '8/1/2027', '13704', '20', '$175'),
    ('Revel Private Wealth', '9/8/2027', '14101', '28', '$161'),
    ('Rogers | Beltran', '5/1/2027', '10619', '15', '$175'),
    ('Salvin', '2/20/2027', '10622', '28', '$175'),
    ('Top Greener', '6/1/2027', '11714', '14', '$179'),
    ('Young Surgical', '2/20/2027', '10593', '28', '$175'),
    ('Wearparts', '7/27/2027', '11318', '15', '$175')
) as seed(client, renewal, jira, allocated, rate)
where roster.client = seed.client;
