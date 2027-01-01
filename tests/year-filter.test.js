import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  currentCalendarYear,
  emptySpendGrid,
  matchesLeadPeriod,
  matchesLeadYear,
  mergeSpendGrid,
  parseYearParam,
  seedSpendGrid,
  spendColumns,
  spendTotal,
  yearLabel,
} from '../src/lib/yearFilter.js'

const leads = [
  { name: 'A', first_contact_date: '2026-03-04', source: 'Direct' },
  { name: 'B', first_contact_date: '2026-12-31', source: 'X' },
  { name: 'C', first_contact_date: '2027-01-01', source: 'Direct' },
  { name: 'D', first_contact_date: '', source: 'Referral' },
]

describe('year filter', () => {
  it('defaults to the current Pacific calendar year and accepts all time', () => {
    assert.equal(currentCalendarYear(new Date('2027-01-01T08:00:00Z')), '2027')
    assert.equal(parseYearParam('', new Date('2027-01-01T08:00:00Z')), '2027')
    assert.equal(parseYearParam('2026', new Date('2027-01-01T08:00:00Z')), '2026')
    assert.equal(parseYearParam('all'), 'all')
    assert.equal(parseYearParam('nope', new Date('2027-01-01T08:00:00Z')), '2027')
    assert.equal(yearLabel('2026'), '2026')
    assert.equal(yearLabel('all'), 'All time')
  })

  it('filters leads by first contact date and keeps undated rows in all time only', () => {
    assert.deepEqual(leads.filter((row) => matchesLeadYear(row, '2026')).map((row) => row.name), ['A', 'B'])
    assert.deepEqual(leads.filter((row) => matchesLeadYear(row, '2027')).map((row) => row.name), ['C'])
    assert.equal(leads.filter((row) => matchesLeadYear(row, 'all')).length, 4)
    assert.equal(matchesLeadPeriod(leads[0], { year: '2026', monthView: '3' }), true)
    assert.equal(matchesLeadPeriod(leads[2], { year: '2026', monthView: '1' }), false)
    assert.equal(matchesLeadPeriod(leads[2], { year: 'all', monthView: '1' }), true)
  })

  it('keeps 2026 spend keys and starts 2027 at zero', () => {
    const channels = ['Direct', 'SEO (organic)']
    const seeded = seedSpendGrid(channels, { Direct: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'SEO (organic)': [2500, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] })
    assert.equal(seeded['SEO (organic)']['2026-01'], '2500')
    assert.equal(seeded['SEO (organic)']['2027-01'], '')
    const merged = mergeSpendGrid(channels, { Direct: { '2026-07': '240' } })
    assert.equal(merged.Direct['2026-07'], '240')
    assert.equal(merged.Direct['2027-07'], '')
    assert.equal(spendTotal(merged, 'Direct', '2026'), 240)
    assert.equal(spendTotal(merged, 'Direct', '2027'), 0)
    assert.equal(spendColumns('2027').length, 12)
    assert.equal(spendColumns('all').length, 24)
    assert.equal(emptySpendGrid(channels).Direct['2026-01'], '')
  })
})
