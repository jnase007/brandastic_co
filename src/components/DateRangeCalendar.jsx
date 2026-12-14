import { useMemo, useState } from 'react'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function parts(iso) {
  const [year, month, day] = String(iso || '').split('-').map(Number)
  return { year, month, day }
}

function iso(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function shiftView(year, month, delta) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 }
}

export default function DateRangeCalendar({ start, end, max, onChange }) {
  const initial = parts(end || start || max)
  const [view, setView] = useState({ year: initial.year, month: initial.month })
  const [anchor, setAnchor] = useState(start && end ? '' : start || '')

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(view.year, view.month - 1, 1))
    const lead = first.getUTCDay()
    const days = new Date(Date.UTC(view.year, view.month, 0)).getUTCDate()
    const items = []
    for (let index = 0; index < lead; index += 1) items.push(null)
    for (let day = 1; day <= days; day += 1) items.push(iso(view.year, view.month, day))
    return items
  }, [view])

  function pick(day) {
    if (!day || (max && day > max)) return
    if (!anchor) {
      setAnchor(day)
      return
    }
    const nextStart = anchor < day ? anchor : day
    const nextEnd = anchor < day ? day : anchor
    setAnchor('')
    onChange(nextStart, nextEnd)
  }

  const rangeStart = anchor || start
  const rangeEnd = anchor ? '' : end

  return (
    <div className="tm-cal" data-testid="custom-calendar">
      <p className="tm-cal-hint">
        {anchor ? `Start ${anchor}. Choose the end date.` : 'Choose a start date, then an end date.'}
      </p>
      <div className="tm-cal-nav">
        <button type="button" aria-label="Previous month" onClick={() => setView((current) => shiftView(current.year, current.month, -1))}>‹</button>
        <strong>{MONTHS[view.month - 1]} {view.year}</strong>
        <button type="button" aria-label="Next month" onClick={() => setView((current) => shiftView(current.year, current.month, 1))}>›</button>
      </div>
      <div className="tm-cal-grid" role="grid" aria-label="Choose dates">
        {WEEKDAYS.map((day) => <span key={day} className="tm-cal-dow">{day}</span>)}
        {cells.map((day, index) => {
          if (!day) return <span key={`empty-${index}`} />
          const disabled = Boolean(max && day > max)
          const selected = day === rangeStart || day === rangeEnd || day === start || day === end
          const inside = !anchor && start && end && day > start && day < end
          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={`${MONTHS[view.month - 1]} ${parts(day).day}, ${view.year}`}
              className={selected ? 'is-selected' : inside ? 'is-in-range' : ''}
              onClick={() => pick(day)}
            >
              {parts(day).day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
