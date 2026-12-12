import { useEffect, useMemo, useState } from 'react'
import chamberEvents from '../data/chamberEvents.json'
import {
  eventDomId,
  eventsByDate,
  filterChamberEvents,
  formatEventWhen,
  formatMonthLabel,
  groupChamberEventsByMonth,
  pacificDate,
} from '../lib/chamberEvents'
import { monthMatrix, shiftMonth, visibleCalendarMonths } from '../lib/rfps'
import { cn } from '../lib/utils'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'recommended', label: 'Recommended' },
  { id: 'chamber', label: 'Chamber' },
  { id: 'education', label: 'Education Conferences' },
  { id: 'starred', label: 'Starred only' },
]

const CHAMBERS = [
  { id: 'chamber', label: 'Both chambers' },
  { id: 'Newport Beach', label: 'Newport Beach' },
  { id: 'Irvine', label: 'Irvine' },
]

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const CALENDAR_FIRST = '2026-12'
const CALENDAR_LAST = '2027-12'

function calendarStartFor(now) {
  const month = pacificDate(now).slice(0, 7)
  if (month < CALENDAR_FIRST) return CALENDAR_FIRST
  if (month > CALENDAR_LAST) return '2027-11'
  return month
}

function EventList({ events }) {
  return (
    <ul className="mt-3 space-y-3">
      {events.map((event) => {
        const education = event.category === 'Education Conference'
        return (
          <li id={eventDomId(event)} key={`${event.date || 'tba'}-${event.title}`} className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-3" data-testid="chamber-event">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {event.starred ? <span className="text-base leading-none text-[#C9A227]" aria-hidden="true">★</span> : null}
                  <h3 className="text-base font-semibold text-slate-900">{event.title}</h3>
                  {event.recommended ? (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800">Recommended</span>
                  ) : null}
                </div>
                {event.starred && event.star_reason ? (
                  <p className="mt-1 text-xs leading-4 text-[#C9A227]">★ Recommended: {event.star_reason}</p>
                ) : null}
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {education ? event.organizer : event.chamber}
                </p>
                <p className="mt-1 text-sm text-slate-700">{formatEventWhen(event)}</p>
                <p className="mt-1 text-sm text-slate-600">{event.location}</p>
              </div>
              <a
                href={event.signup_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 shrink-0 items-center rounded-full bg-brand-orange px-4 text-sm font-semibold text-white hover:bg-brand-orange/90"
              >
                Sign up
              </a>
            </div>
            <p className="mt-2 text-sm leading-5 text-slate-600">{event.description}</p>
            {event.member_cost ? <p className="mt-2 text-sm font-medium text-slate-800">Member cost: {event.member_cost}</p> : null}
            {education && event.exhibit ? <p className="mt-2 text-sm text-slate-700">Exhibit: {event.exhibit}</p> : null}
            {education && event.why ? <p className="mt-2 text-xs leading-4 text-slate-500">{event.why}</p> : null}
            {event.notes ? <p className="mt-2 text-xs leading-4 text-slate-500">{event.notes}</p> : null}
          </li>
        )
      })}
    </ul>
  )
}

export default function ChamberEvents() {
  const [filter, setFilter] = useState('all')
  const [now, setNow] = useState(() => new Date())
  const [calendarStart, setCalendarStart] = useState(() => calendarStartFor(new Date()))
  const [selectedDay, setSelectedDay] = useState('')

  useEffect(() => {
    const previous = document.title
    document.title = 'Events'
    const timer = setInterval(() => setNow(new Date()), 60 * 60 * 1000)
    return () => {
      document.title = previous
      clearInterval(timer)
    }
  }, [])

  const visible = useMemo(
    () => filterChamberEvents(chamberEvents, filter, now),
    [filter, now],
  )
  const { groups, tba } = useMemo(() => groupChamberEventsByMonth(visible), [visible])
  const byDate = useMemo(() => eventsByDate(visible), [visible])
  const today = pacificDate(now)
  const calendarMonths = visibleCalendarMonths(calendarStart, CALENDAR_LAST)
  const chamberOn = filter === 'chamber' || filter === 'Newport Beach' || filter === 'Irvine'

  function openDay(iso) {
    setSelectedDay((current) => (current === iso ? '' : iso))
    const match = (byDate.get(iso) || [])[0]
    if (!match) return
    document.getElementById(eventDomId(match))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-full bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Sales</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Events</h1>
        <p className="mt-1 text-sm text-slate-500">Newport Beach and Irvine chambers, plus education conferences. Times are Pacific.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter events">
          {FILTERS.map((item) => {
            const selected = item.id === 'chamber' ? chamberOn : filter === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(item.id)}
                className={
                  selected
                    ? 'h-9 rounded-full bg-brand-orange px-3 text-sm font-semibold text-white'
                    : 'h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700'
                }
              >
                {item.label}
              </button>
            )
          })}
        </div>
        {chamberOn ? (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Chamber">
            {CHAMBERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={
                  filter === item.id
                    ? 'h-8 rounded-full bg-slate-900 px-3 text-xs font-semibold text-white'
                    : 'h-8 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700'
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <section aria-label="Event calendar" className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="event-calendar">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
              <li className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-500" />Chamber</li>
              <li className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" />Education</li>
              <li className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-md ring-2 ring-amber-500" />Recommended</li>
              <li className="inline-flex items-center gap-1.5 text-[#C9A227]">★ Recommended</li>
              <li className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-md ring-2 ring-brand-orange" />Today</li>
            </ul>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCalendarStart((month) => shiftMonth(month, -1))}
              disabled={calendarStart <= CALENDAR_FIRST}
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              Previous months
            </button>
            <button
              type="button"
              onClick={() => setCalendarStart((month) => shiftMonth(month, 1))}
              disabled={calendarStart >= CALENDAR_LAST}
              data-testid="event-calendar-next"
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              Next months
            </button>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {calendarMonths.map((yearMonth) => (
              <div key={yearMonth}>
                <h2 className="mb-2 text-sm font-semibold text-slate-800">{formatMonthLabel(yearMonth)}</h2>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1">
                  {monthMatrix(yearMonth).map((iso, index) => {
                    if (!iso) return <div key={`${yearMonth}-empty-${index}`} />
                    const items = byDate.get(iso) || []
                    const education = items.some((event) => event.category === 'Education Conference')
                    const chamber = items.some((event) => event.category !== 'Education Conference')
                    const recommended = items.some((event) => event.recommended)
                    const starred = items.some((event) => event.starred)
                    const selected = selectedDay === iso
                    const dayNumber = Number(iso.slice(-2))
                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={!items.length}
                        onClick={() => openDay(iso)}
                        aria-pressed={selected}
                        title={items.map((event) => event.title).join('\n')}
                        aria-label={items.length ? `${iso}, ${items.map((event) => event.title).join(', ')}` : iso}
                        className={cn(
                          'flex h-11 flex-col items-center justify-center rounded-lg text-xs disabled:opacity-100',
                          selected && 'bg-brand-orange font-semibold text-white',
                          !selected && iso === today && !recommended && 'ring-2 ring-brand-orange',
                          !selected && recommended && iso !== today && 'ring-2 ring-amber-500',
                          !selected && recommended && iso === today && 'ring-2 ring-brand-orange outline outline-2 outline-offset-1 outline-amber-500',
                          !selected && education && !chamber && 'bg-violet-50 font-semibold text-violet-800',
                          !selected && chamber && !education && 'bg-sky-50 font-semibold text-sky-800',
                          !selected && education && chamber && 'bg-slate-50 font-semibold text-slate-800',
                          !items.length && 'text-slate-400',
                        )}
                      >
                        <span className="inline-flex items-center gap-0.5">
                          {dayNumber}
                          {starred ? <span className={cn('text-[10px] leading-none', selected ? 'text-white' : 'text-[#C9A227]')} aria-hidden="true">★</span> : null}
                        </span>
                        {items.length ? (
                          <span className="mt-0.5 flex gap-0.5">
                            {chamber ? <span className={cn('h-1.5 w-1.5 rounded-full', selected ? 'bg-white' : 'bg-sky-500')} /> : null}
                            {education ? <span className={cn('h-1.5 w-1.5 rounded-full', selected ? 'bg-white' : 'bg-violet-500')} /> : null}
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
        {groups.length || tba.length ? (
          <div className="mt-6 space-y-8" data-testid="chamber-events">
            {groups.map((group) => (
              <section key={group.month} aria-labelledby={`chamber-month-${group.month}`}>
                <h2 id={`chamber-month-${group.month}`} className="text-sm font-semibold text-slate-800">{formatMonthLabel(group.month)}</h2>
                <EventList events={group.events} />
              </section>
            ))}
            {tba.length ? (
              <section aria-labelledby="chamber-month-tba">
                <h2 id="chamber-month-tba" className="text-sm font-semibold text-slate-800">Date TBA</h2>
                <EventList events={tba} />
              </section>
            ) : null}
          </div>
        ) : (
          <p className="mt-6 text-sm text-slate-600">No upcoming events in this filter.</p>
        )}
      </div>
    </div>
  )
}
