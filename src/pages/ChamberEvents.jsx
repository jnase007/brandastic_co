import { useEffect, useMemo, useState } from 'react'
import chamberEvents from '../data/chamberEvents.json'
import {
  filterChamberEvents,
  formatEventWhen,
  formatMonthLabel,
  groupChamberEventsByMonth,
} from '../lib/chamberEvents'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'recommended', label: 'Recommended' },
  { id: 'chamber', label: 'Chamber' },
  { id: 'education', label: 'Education Conferences' },
]

const CHAMBERS = [
  { id: 'chamber', label: 'Both chambers' },
  { id: 'Newport Beach', label: 'Newport Beach' },
  { id: 'Irvine', label: 'Irvine' },
]

function EventList({ events }) {
  return (
    <ul className="mt-3 space-y-3">
      {events.map((event) => {
        const education = event.category === 'Education Conference'
        return (
          <li key={`${event.date || 'tba'}-${event.title}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3" data-testid="chamber-event">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{event.title}</h3>
                  {event.recommended ? (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800">Recommended</span>
                  ) : null}
                </div>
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

  useEffect(() => {
    const previous = document.title
    document.title = 'Events'
    const timer = setInterval(() => setNow(new Date()), 60 * 60 * 1000)
    return () => {
      document.title = previous
      clearInterval(timer)
    }
  }, [])

  const { groups, tba } = useMemo(
    () => groupChamberEventsByMonth(filterChamberEvents(chamberEvents, filter, now)),
    [filter, now],
  )
  const chamberOn = filter === 'chamber' || filter === 'Newport Beach' || filter === 'Irvine'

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
