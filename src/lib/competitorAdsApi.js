import { supabase } from './supabase'

async function token() {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token || ''
}

function init(method, access, body) {
  return {
    method,
    cache: 'no-store',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${access}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }
}

export async function fetchWatchlist() {
  const access = await token()
  if (!access) return { status: 'unauthorized' }
  const response = await fetch('/api/competitor-watchlist', init('GET', access))
  if (response.status === 401) return { status: 'unauthorized' }
  if (!response.ok) return { status: 'error' }
  const body = await response.json().catch(() => null)
  return { status: 'ready', ...body }
}

export async function saveWatchCompetitor(input) {
  const access = await token()
  if (!access) return { status: 'unauthorized' }
  const response = await fetch('/api/competitor-watchlist', init('POST', access, input))
  const body = await response.json().catch(() => null)
  if (!response.ok) return { status: 'error', error: body?.error || 'Could not save' }
  return { status: 'ready', ...body }
}

export async function fetchCompetitorAds(competitor) {
  const access = await token()
  if (!access) return { status: 'unauthorized' }
  const params = new URLSearchParams()
  if (competitor.id) params.set('id', competitor.id)
  if (competitor.domain) params.set('domain', competitor.domain)
  if (competitor.name) params.set('name', competitor.name)
  if (competitor.tag) params.set('tag', competitor.tag)
  const response = await fetch(`/api/competitor-ads?${params.toString()}`, init('GET', access))
  if (response.status === 401) return { status: 'unauthorized' }
  if (!response.ok) return { status: 'error', error: 'Could not load ads' }
  const body = await response.json().catch(() => null)
  if (!body?.platforms) return { status: 'error', error: 'Could not load ads' }
  return { status: 'ready', report: body }
}
