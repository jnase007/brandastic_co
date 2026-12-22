import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  formatHoursUsed,
  hoursAreOverAllocated,
  hoursForRosterRow,
  loggedHoursThisMonth,
  matchProfitClient,
} from '../src/lib/brandCareHours.js'

const bounds = { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' }

const data = {
  bounds,
  clients: [
    {
      slug: 'revel-private-wealth',
      name: 'Revel Private Wealth',
      jiraId: '14101',
      allocatedHours: 28,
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
})
