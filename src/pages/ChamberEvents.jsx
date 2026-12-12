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
  { id: 'Newport Beach', label: 'Newport Beach' },
  { id: 'Irvine', label: 'Irvine' },
]

export default function ChamberEvents() {
  const [filter, setFilter] = useState('all')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const previous = document.title
    document.title = 'Chamber events'
    const timer = setInterval(() => setNow(new Date()), 60 * 60 * 1000)
    return () => {
      document.title = previous
      clearInterval(timer)
    }
  }, [])

  const groups = useMemo(
    () => groupChamberEventsByMonth(filterChamberEvents(chamberEvents, filter, now)),
    [filter, now],
  )

  return (
    <div className="min-h-full bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Sales</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Chamber events</h1>
        <p className="mt-1 text-sm text-slate-500">Newport Beach and Irvine Chambers of Commerce. Times are Pacific.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter events">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={
                filter === item.id
                  ? 'h-9 rounded-full bg-brand-orange px-3 text-sm font-semibold text-white'
                  : 'h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700'
              }
            >
              {item.label}
            </button>
          ))}
        </div>
        {groups.length ? (
          <div className="mt-6 space-y-8" data-testid="chamber-events">
            {groups.map((group) => (
              <section key={group.month} aria-labelledby={`chamber-month-${group.month}`}>
                <h2 id={`chamber-month-${group.month}`} className="text-sm font-semibold text-slate-800">{formatMonthLabel(group.month)}</h2>
                <ul className="mt-3 space-y-3">
                  {group.events.map((event) => (
                    <li key={`${event.date}-${event.title}`} className="rounded-2xl border border-slate-200 bg-white px-4 py-3" data-testid="chamber-event">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-slate-900">{event.title}</h3>
                            {event.recommended ? (
                              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-orange-800">Recommended</span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{event.chamber}</p>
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
                      {event.notes ? <p className="mt-2 text-xs leading-4 text-slate-500">{event.notes}</p> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-sm text-slate-600">No upcoming events in this filter.</p>
        )}
      </div>
    </div>
  )
}
