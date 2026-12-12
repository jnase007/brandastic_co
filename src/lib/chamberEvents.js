export function pacificDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function isUpcomingEvent(event, now = new Date()) {
  return String(event?.date || '') >= pacificDate(now)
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
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    const start = minutes(a.start_time) - minutes(b.start_time)
    if (start) return start
    return String(a.title).localeCompare(String(b.title))
  })
}

export function filterChamberEvents(events, filter, now = new Date()) {
  return events.filter((event) => {
    if (!isUpcomingEvent(event, now)) return false
    if (filter === 'recommended') return event.recommended === true
    if (filter === 'Newport Beach' || filter === 'Irvine') return event.chamber === filter
    return true
  })
}

export function groupChamberEventsByMonth(events) {
  const groups = []
  for (const event of sortChamberEvents(events)) {
    const month = String(event.date).slice(0, 7)
    let group = groups.find((item) => item.month === month)
    if (!group) {
      group = { month, events: [] }
      groups.push(group)
    }
    group.events.push(event)
  }
  groups.sort((a, b) => a.month.localeCompare(b.month))
  return groups
}

export function formatMonthLabel(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

export function formatEventWhen(event) {
  const [year, month, day] = String(event.date).split('-').map(Number)
  const date = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
  if (event.start_time && event.end_time) return `${date} · ${event.start_time}–${event.end_time} PT`
  if (event.start_time) return `${date} · ${event.start_time} PT`
  return date
}
