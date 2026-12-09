import { supabase } from './supabase'

const PROFIT_KEY = 'brd-profit-data-v1'
const TEAM_KEY = 'brd-team-data-v2'

function readCache(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '')
    if (!parsed?.data) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* quota */
  }
}

export function cachedProfitability() {
  return readCache(PROFIT_KEY)
}

export function cachedTeam(fromMonth) {
  return readCache(teamCacheKey(fromMonth))
}

function teamCacheKey(fromMonth) {
  return fromMonth ? `${TEAM_KEY}:${fromMonth}` : TEAM_KEY
}

function dashDataUrl(path) {
  return import.meta.env.DEV ? path : `https://dash.brandastic.com${path}`
}

export async function fetchProfitability() {
  const res = await fetch(dashDataUrl('/api/profitability-data'))
  const body = await res.json()
  if (!res.ok) throw new Error(body.error || 'Could not load profitability')
  writeCache(PROFIT_KEY, body)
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
