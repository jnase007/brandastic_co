/**
 * Current-month logged hours for the Brand Care roster.
 * Uses the same Tempo profitability payload and month window as the
 * Marketing Retainers cards, then matches each roster row by Jira project id
 * first and by client name/slug when a Jira id is missing.
 */

function text(value) {
  return value == null ? '' : String(value)
}

export function jiraKey(value) {
  return text(value).trim()
}

export function clientNameKey(value) {
  return text(value).toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function clientSlug(value) {
  return text(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function parseAllocatedHours(value) {
  const amount = Number.parseFloat(text(value).replace(/,/g, ''))
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

/** Same rounding the retainer cards use before they print a logged-hours figure. */
export function roundLoggedHours(hours) {
  return Math.round((Number(hours) || 0) * 10) / 10
}

export function formatHoursNumber(hours) {
  return String(Math.round(Number(hours) || 0))
}

export function formatHoursUsed(hours) {
  if (!hours || hours.logged == null) return '—'
  const logged = formatHoursNumber(hours.logged)
  if (hours.allocated != null && hours.allocated > 0) {
    return `${logged} / ${formatHoursNumber(hours.allocated)} hrs`
  }
  return `${logged} hrs`
}

export function hoursAreOverAllocated(hours) {
  if (!hours || hours.logged == null || hours.allocated == null || hours.allocated <= 0) return false
  return hours.logged > hours.allocated
}

/** Fill width for the Brand Care hours bar. Over-allocation stays a full red bar. */
export function hoursBarFillPercent(hours) {
  if (!hours || hours.logged == null || hours.allocated == null || hours.allocated <= 0) return null
  if (hours.logged > hours.allocated) return 100
  const pct = (Number(hours.logged) / hours.allocated) * 100
  if (!Number.isFinite(pct)) return null
  return Math.min(100, Math.max(0, pct))
}

export function hoursBarTone(hours) {
  if (hoursBarFillPercent(hours) == null) return null
  return hoursAreOverAllocated(hours) ? 'over' : 'ok'
}

function monthEntries(data, slug) {
  const bounds = data?.bounds
  const clients = Array.isArray(data?.clients) ? data.clients : []
  const entries = Array.isArray(data?.entries) ? data.entries : []
  if (!bounds?.monthStart || !bounds?.asOf || !slug) return []
  const known = clients.some((client) => client.slug === slug)
  if (!known) return []
  return entries.filter((entry) => (
    entry.clientSlug === slug
    && entry.date >= bounds.monthStart
    && entry.date <= bounds.asOf
  ))
}

export function loggedHoursThisMonth(data, slug) {
  const minutes = monthEntries(data, slug).reduce((sum, entry) => sum + (Number(entry.minutes) || 0), 0)
  return roundLoggedHours(minutes / 60)
}

export function matchProfitClient(row, clients) {
  const list = Array.isArray(clients) ? clients : []
  const jira = jiraKey(row?.jira)
  if (jira) {
    const byJira = list.find((client) => jiraKey(client.jiraId) === jira)
    if (byJira) return byJira
  }
  const slug = clientSlug(row?.client)
  if (slug) {
    const bySlug = list.find((client) => client.slug === slug)
    if (bySlug) return bySlug
  }
  const name = clientNameKey(row?.client)
  if (!name) return null
  return list.find((client) => clientNameKey(client.name) === name) || null
}

export function hoursForRosterRow(row, data) {
  if (!data || !Array.isArray(data.clients)) return null
  const client = matchProfitClient(row, data.clients)
  if (!client) return null
  const logged = loggedHoursThisMonth(data, client.slug)
  const allocated = client.allocatedHours != null && client.allocatedHours > 0
    ? client.allocatedHours
    : parseAllocatedHours(row?.allocated)
  return {
    slug: client.slug,
    name: client.name,
    jiraId: jiraKey(client.jiraId) || jiraKey(row?.jira),
    jiraProjectKey: text(client.jiraKey).trim(),
    logged,
    allocated,
  }
}

export function hoursByRosterId(rows, data) {
  const map = new Map()
  for (const row of rows || []) {
    map.set(row.id, hoursForRosterRow(row, data))
  }
  return map
}
