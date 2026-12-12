export function pacificDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function eventLastDate(event) {
  return event?.end_date || event?.date || ''
}

export function isUpcomingEvent(event, now = new Date()) {
  if (!event?.date) return true
  return eventLastDate(event) >= pacificDate(now)
}

function minutes(clock) {
  const match = String(clock || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!match) return 24 * 60
  let hour = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hour += 12
  return hour * 60 + Number(match[2])
}

export function sortChamberEvents(events) {
  return [...events].sort((a, b) => {
    if (Boolean(a.recommended) !== Boolean(b.recommended)) return a.recommended ? -1 : 1
    const left = a.date || '9999-99-99'
    const right = b.date || '9999-99-99'
    if (left !== right) return left < right ? -1 : 1
    const start = minutes(a.start_time) - minutes(b.start_time)
    if (start) return start
    return String(a.title).localeCompare(String(b.title))
  })
}

export function filterChamberEvents(events, filter, now = new Date()) {
  return events.filter((event) => {
    if (!isUpcomingEvent(event, now)) return false
    if (filter === 'recommended') return event.recommended === true
    if (filter === 'starred') return event.starred === true
    if (filter === 'education') return event.category === 'Education Conference'
    if (filter === 'chamber') return event.category === 'Chamber'
    if (filter === 'Newport Beach' || filter === 'Irvine') return event.category === 'Chamber' && event.chamber === filter
    return true
  })
}

export function groupChamberEventsByMonth(events) {
  const groups = []
  const tba = []
  for (const event of sortChamberEvents(events)) {
    if (!event.date) {
      tba.push(event)
      continue
    }
    const month = String(event.date).slice(0, 7)
    let group = groups.find((item) => item.month === month)
    if (!group) {
      group = { month, events: [] }
      groups.push(group)
    }
    group.events.push(event)
  }
  groups.sort((a, b) => a.month.localeCompare(b.month))
  return { groups, tba }
}

export function formatMonthLabel(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

function formatDay(iso) {
  const [year, month, day] = String(iso).split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

function nextIso(iso) {
  const [year, month, day] = String(iso).split('-').map(Number)
  const date = new Date(year, month - 1, day + 1)
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0')
  const nextDay = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`
}

/** Every calendar day an event occupies, including multi-day ranges. */
export function eventDates(event) {
  if (!event?.date) return []
  const end = event.end_date && event.end_date > event.date ? event.end_date : event.date
  const dates = []
  let cursor = event.date
  while (cursor <= end && dates.length < 40) {
    dates.push(cursor)
    if (cursor === end) break
    cursor = nextIso(cursor)
  }
  return dates
}

export function eventsByDate(events) {
  const map = new Map()
  for (const event of events) {
    for (const iso of eventDates(event)) {
      const list = map.get(iso) || []
      list.push(event)
      map.set(iso, list)
    }
  }
  return map
}

export function eventDomId(event) {
  const slug = String(event.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `event-${event.date || 'tba'}-${slug}`
}

export function formatEventWhen(event) {
  if (!event?.date) return 'Date TBA'
  const range = event.end_date && event.end_date !== event.date
    ? `${formatDay(event.date)} – ${formatDay(event.end_date)}`
    : formatDay(event.date)
  if (event.start_time && event.end_time) return `${range} · ${event.start_time}–${event.end_time} PT`
  if (event.start_time) return `${range} · ${event.start_time} PT`
  return range
}
