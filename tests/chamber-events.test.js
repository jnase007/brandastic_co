import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  filterChamberEvents,
  eventDates,
  eventsByDate,
  formatEventWhen,
  groupChamberEventsByMonth,
  isUpcomingEvent,
} from '../src/lib/chamberEvents.js'

const events = JSON.parse(readFileSync(new URL('../src/data/chamberEvents.json', import.meta.url), 'utf8'))
const dec12 = new Date('2026-12-12T21:00:00.000Z')

describe('events', () => {
  it('keeps the listings and hides dates before today in Pacific', () => {
    assert.equal(events.length, 43)
    assert.equal(events.filter((event) => event.category === 'Chamber').length, 23)
    assert.equal(events.filter((event) => event.category === 'Education Conference').length, 20)
    assert.equal(events.every((event) => event.signup_url && !event.signup_url.endsWith('/calendar')), true)
    assert.equal(isUpcomingEvent({ date: '2026-12-11' }, dec12), false)
    assert.equal(isUpcomingEvent({ date: '2026-12-16', end_date: '2026-12-20' }, new Date('2026-12-18T20:00:00.000Z')), true)
    assert.equal(isUpcomingEvent({ date: null }, dec12), true)
    assert.equal(filterChamberEvents(events, 'all', dec12).length, 43)
    const later = filterChamberEvents(events, 'all', new Date('2027-02-01T20:00:00.000Z'))
    assert.equal(later.some((event) => event.date && event.date < '2027-02-01' && (event.end_date || event.date) < '2027-02-01'), false)
    assert.equal(later.some((event) => !event.date), true)
  })

  it('groups by month, keeps TBA at the bottom, and pins recommended events first', () => {
    const { groups, tba } = groupChamberEventsByMonth(filterChamberEvents(events, 'all', dec12))
    assert.equal(groups[0].month, '2026-12')
    assert.equal(groups.at(-1).month > '2027-03', true)
    const january = groups.find((group) => group.month === '2027-01')
    assert.equal(january.events[0].recommended, true)
    assert.equal(tba.length, 1)
    assert.equal(tba[0].title, 'TABS Annual Conference 2027')
    assert.equal(filterChamberEvents(events, 'Irvine', dec12).every((event) => event.chamber === 'Irvine'), true)
    assert.equal(filterChamberEvents(events, 'education', dec12).every((event) => event.category === 'Education Conference'), true)
    assert.equal(filterChamberEvents(events, 'recommended', dec12).every((event) => event.recommended), true)
    const starred = filterChamberEvents(events, 'starred', dec12).map((event) => event.title).sort()
    assert.deepEqual(starred, [
      'CAIS 2027 Trustee/School Head Conference',
      'CCSA California Charter Schools Conference 2027',
      'EMA 2027 Annual Conference',
      'National Charter Schools Conference (NCSC27)',
      'TABS Annual Conference 2027',
      'Thrive 2027: NAIS Annual Conference',
    ])
    assert.equal(events.filter((event) => event.starred).length, 6)
  })

  it('shows a multi-day range and leaves an all-day event as a date', () => {
    const parade = events.find((event) => event.title.startsWith('118th'))
    assert.equal(formatEventWhen(parade), 'Wed, Dec 16, 2026 – Sun, Dec 20, 2026 · 6:30 PM–9:00 PM PT')
    const tour = events.find((event) => event.title.includes('Balboa Island'))
    assert.equal(formatEventWhen(tour), 'Sun, Dec 13, 2026')
    assert.equal(formatEventWhen({ date: null }), 'Date TBA')
  })

  it('marks every day of a multi-day event and keeps TBA off the calendar', () => {
    const parade = events.find((event) => event.title.startsWith('118th'))
    assert.deepEqual(eventDates(parade), ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'])
    const visible = filterChamberEvents(events, 'education', dec12)
    const map = eventsByDate(visible)
    assert.equal(map.get('2026-12-16'), undefined)
    const tabs = events.find((event) => event.title.startsWith('TABS'))
    assert.deepEqual(eventDates(tabs), [])
  })
})
