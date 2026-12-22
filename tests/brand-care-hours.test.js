import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  formatHoursUsed,
  hoursAreOverAllocated,
  hoursBarFillPercent,
  hoursBarTone,
  hoursForRosterRow,
  loggedHoursThisMonth,
  matchProfitClient,
} from '../src/lib/brandCareHours.js'
import { jiraLinkForRosterRow, jiraProjectHref } from '../src/lib/brandCareJira.js'

const bounds = { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' }

const data = {
  bounds,
  clients: [
    {
      slug: 'revel-private-wealth',
      name: 'Revel Private Wealth',
      jiraId: '14101',
      allocatedHours: 28,
      jiraKey: 'RPW',
    },
    {
      slug: 'calops',
      name: 'CalOps',
      jiraId: '10445',
      allocatedHours: 120,
    },
    {
      slug: 'no-allocation',
      name: 'No Allocation Co',
      jiraId: '19999',
      allocatedHours: null,
    },
  ],
  entries: [
    { clientSlug: 'revel-private-wealth', date: '2026-12-02', minutes: 36 * 60 },
    { clientSlug: 'revel-private-wealth', date: '2026-11-30', minutes: 10 * 60 },
    { clientSlug: 'calops', date: '2026-12-10', minutes: 90 },
    { clientSlug: 'no-allocation', date: '2026-12-04', minutes: 150 },
  ],
}

describe('brand care hours this month', () => {
  it('counts only current-month Tempo minutes, matching the retainer cards', () => {
    assert.equal(loggedHoursThisMonth(data, 'revel-private-wealth'), 36)
    assert.equal(loggedHoursThisMonth(data, 'calops'), 1.5)
    assert.equal(loggedHoursThisMonth(data, 'missing'), 0)
  })

  it('matches a roster row by Jira project id before the client name', () => {
    const byJira = matchProfitClient({ client: 'Different Name', jira: '14101' }, data.clients)
    assert.equal(byJira.slug, 'revel-private-wealth')
    const byName = matchProfitClient({ client: 'Revel Private Wealth', jira: '' }, data.clients)
    assert.equal(byName.slug, 'revel-private-wealth')
    assert.equal(matchProfitClient({ client: 'Unknown Client', jira: '00000' }, data.clients), null)
  })

  it('shows logged hours against allocation and flags an overage', () => {
    const hours = hoursForRosterRow({
      client: 'Revel Private Wealth',
      jira: '14101',
      allocated: '28',
    }, data)
    assert.equal(hours.logged, 36)
    assert.equal(hours.allocated, 28)
    assert.equal(formatHoursUsed(hours), '36 / 28 hrs')
    assert.equal(hoursAreOverAllocated(hours), true)
  })

  it('falls back to the roster allocation and shows an em dash when nothing matches', () => {
    const hours = hoursForRosterRow({
      client: 'No Allocation Co',
      jira: '19999',
      allocated: '12',
    }, data)
    assert.equal(hours.logged, 2.5)
    assert.equal(hours.allocated, 12)
    assert.equal(formatHoursUsed(hours), '3 / 12 hrs')
    assert.equal(hoursAreOverAllocated(hours), false)
    assert.equal(hoursForRosterRow({ client: 'Unknown Client', jira: '' }, data), null)
    assert.equal(formatHoursUsed(null), '—')
  })

  it('fills a green hours bar under allocation and a full red bar when over', () => {
    const under = hoursForRosterRow({
      client: 'No Allocation Co',
      jira: '19999',
      allocated: '12',
    }, data)
    assert.equal(hoursBarTone(under), 'ok')
    assert.equal(hoursBarFillPercent(under), (2.5 / 12) * 100)

    const exact = { logged: 12, allocated: 12 }
    assert.equal(hoursBarTone(exact), 'ok')
    assert.equal(hoursBarFillPercent(exact), 100)

    const over = hoursForRosterRow({
      client: 'Revel Private Wealth',
      jira: '14101',
      allocated: '28',
    }, data)
    assert.equal(hoursBarTone(over), 'over')
    assert.equal(hoursBarFillPercent(over), 100)

    assert.equal(hoursBarFillPercent({ logged: 4, allocated: null }), null)
    assert.equal(hoursBarTone(null), null)
    assert.equal(hoursBarFillPercent(null), null)
  })
})

describe('brand care Jira project links', () => {
  it('opens the matched project key and falls back to a numeric Jira search', () => {
    assert.equal(jiraProjectHref('14101', 'RPW'), 'https://brandastic.atlassian.net/browse/RPW')
    assert.equal(jiraProjectHref('CALOPS', ''), 'https://brandastic.atlassian.net/browse/CALOPS')
    assert.equal(
      jiraProjectHref('10445', ''),
      'https://brandastic.atlassian.net/issues/?jql=project%20%3D%2010445'
    )
    assert.equal(jiraProjectHref('', ''), '')

    const keyed = jiraLinkForRosterRow({ client: 'Revel Private Wealth', jira: '14101' }, data)
    assert.equal(keyed.href, 'https://brandastic.atlassian.net/browse/RPW')
    assert.equal(keyed.keyed, true)

    const numeric = jiraLinkForRosterRow({ client: 'CalOps', jira: '10445' }, data)
    assert.equal(numeric.href, 'https://brandastic.atlassian.net/issues/?jql=project%20%3D%2010445')
    assert.equal(numeric.keyed, false)

    assert.equal(jiraLinkForRosterRow({ client: 'CalOps', jira: '' }, data), null)
  })
})
