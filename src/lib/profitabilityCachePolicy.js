export const PROFIT_FRESH_DAYS = 1
export const PROFIT_MAX_STALE_DAYS = 120

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function daysSinceAsOf(asOf, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf || '') || !/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return null
  const start = Date.parse(`${asOf}T00:00:00Z`)
  const end = Date.parse(`${today}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null
  return Math.round((end - start) / 86400000)
}

/** fresh: paint immediately. stale: only after a failed refresh, with a warning. expired: drop. */
export function classifyProfitCache(entry, today) {
  if (!entry?.data || typeof entry.data !== 'object') return 'missing'
  const age = daysSinceAsOf(entry.data.bounds?.asOf, today)
  if (age == null) {
    const at = Number(entry.at)
    const todayMs = Date.parse(`${today}T00:00:00Z`)
    const atAge = Number.isFinite(at) && Number.isFinite(todayMs) ? (todayMs - at) / 86400000 : PROFIT_MAX_STALE_DAYS + 1
    return atAge > PROFIT_MAX_STALE_DAYS ? 'expired' : 'stale'
  }
  if (age < 0 || age <= PROFIT_FRESH_DAYS) return 'fresh'
  if (age <= PROFIT_MAX_STALE_DAYS) return 'stale'
  return 'expired'
}

export function formatCachedAsOf(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '')
  if (!match) return ''
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return ''
  return `${MONTHS[month - 1]} ${day}, ${match[1]}`
}

export function profitabilityStaleMessage(errorMessage, data) {
  const reason = String(errorMessage || 'Could not load profitability').replace(/\.+$/, '')
  const asOf = formatCachedAsOf(data?.bounds?.asOf)
  if (asOf) return `${reason}. Showing cached data through ${asOf}.`
  return `${reason}. Showing the last profitability data that loaded.`
}
