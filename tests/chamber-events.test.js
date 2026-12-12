import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  filterChamberEvents,
  formatEventWhen,
  groupChamberEventsByMonth,
  isUpcomingEvent,
} from '../src/lib/chamberEvents.js'

const events = JSON.parse(readFileSync(new URL('../src/data/chamberEvents.json', import.meta.url), 'utf8'))
const dec12 = new Date('2026-12-12T21:00:00.000Z')

describe('chamber events', () => {
  it('keeps the 25 chamber listings and hides dates before today in Pacific', () => {
    assert.equal(events.length, 25)
    assert.equal(events.filter((event) => event.recommended).length, 8)
    assert.equal(isUpcomingEvent({ date: '2026-12-11' }, dec12), false)
    assert.equal(isUpcomingEvent({ date: '2026-12-13' }, dec12), true)
    assert.equal(filterChamberEvents(events, 'all', dec12).length, 25)
    assert.equal(filterChamberEvents(events, 'all', new Date('2027-02-01T20:00:00.000Z')).some((event) => event.date < '2027-02-01'), false)
  })

  it('groups by month and pins recommended events first', () => {
    const groups = groupChamberEventsByMonth(filterChamberEvents(events, 'all', dec12))
    assert.deepEqual(groups.map((group) => group.month), ['2026-12', '2027-01', '2027-02', '2027-03'])
    const january = groups.find((group) => group.month === '2027-01')
    assert.equal(january.events[0].recommended, true)
    assert.equal(january.events.findIndex((event) => !event.recommended) > 0, true)
    const irvine = filterChamberEvents(events, 'Irvine', dec12)
    assert.equal(irvine.every((event) => event.chamber === 'Irvine'), true)
    assert.equal(filterChamberEvents(events, 'recommended', dec12).every((event) => event.recommended), true)
  })

  it('shows Pacific times and leaves an all-day event as a date', () => {
    const parade = events.find((event) => event.title.startsWith('118th'))
    assert.equal(formatEventWhen(parade), 'Wed, Dec 16, 2026 · 6:30 PM–9:00 PM PT')
    const tour = events.find((event) => event.title.includes('Balboa Island'))
    assert.equal(formatEventWhen(tour), 'Sun, Dec 13, 2026')
  })
})
