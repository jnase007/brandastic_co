import { supabase } from './supabase'
import {
  classifyProfitCache,
  profitabilityStaleMessage,
} from './profitabilityCachePolicy'

const PROFIT_KEY = 'brd-profit-data-v2'
const LEGACY_PROFIT_KEY = 'brd-profit-data-v1'
const TEAM_KEY = 'brd-team-data-v2'

export { profitabilityStaleMessage }

function losAngelesToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())
}

function readEntry(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '')
    if (!parsed?.data) return null
    return { at: parsed.at, data: parsed.data }
  } catch {
    return null
  }
}

function readCache(key) {
  return readEntry(key)?.data || null
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
    if (key === PROFIT_KEY) localStorage.removeItem(LEGACY_PROFIT_KEY)
  } catch {
    /* quota */
  }
}

export function cachedProfitability(today = losAngelesToday()) {
  const entry = readEntry(PROFIT_KEY)
  return classifyProfitCache(entry, today) === 'fresh' ? entry.data : null
}

/** Last usable snapshot, including the old v1 key, when a live refresh fails. */
export function staleProfitability(today = losAngelesToday()) {
  const current = readEntry(PROFIT_KEY)
  const currentKind = classifyProfitCache(current, today)
  if (currentKind === 'fresh' || currentKind === 'stale') return current.data
  const legacy = readEntry(LEGACY_PROFIT_KEY)
  const legacyKind = classifyProfitCache(legacy, today)
  if (legacyKind === 'fresh' || legacyKind === 'stale') return legacy.data
  return null
}

export function cachedTeam(fromMonth) {
  return readCache(teamCacheKey(fromMonth))
}

function teamCacheKey(fromMonth) {
  return fromMonth ? `${TEAM_KEY}:${fromMonth}` : TEAM_KEY
}

export async function fetchProfitability(slug) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in required')
  const params = new URLSearchParams()
  if (slug) params.set('slug', slug)
  const query = params.toString()
  const res = await fetch(`/api/profitability-data${query ? `?${query}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || 'Could not load profitability')
  if (!slug) writeCache(PROFIT_KEY, body)
  return body
}

export async function fetchTeam(fromMonth) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in required')
  const params = new URLSearchParams()
  if (fromMonth) params.set('from', fromMonth)
  const query = params.toString()
  const res = await fetch(`/api/team-performance-data${query ? `?${query}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error || 'Could not load team')
  writeCache(teamCacheKey(fromMonth), body)
  return body
}
