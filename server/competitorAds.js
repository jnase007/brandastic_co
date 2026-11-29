/* eslint-env node */
/**
 * Competitor ad libraries.
 *
 * Company matching (name, domain, and the advertiser page linked from the
 * company site) follows the approach in ad-library-mcp:
 * https://github.com/at-dan/ad-library-mcp
 * MIT License, Copyright (c) 2026. The license text is in
 * server/competitorAds/AD-LIBRARY-MCP-LICENSE.
 *
 * Meta and Google calls in that project go through the paid ScrapeCreators API.
 * This module does not require that key. It reads the public Google Ads
 * Transparency Center, the public Meta Ad Library page, and the public
 * LinkedIn Ad Library. If SCRAPECREATORS_API_KEY is set later, that client is
 * used as an optional source and public results are kept when it fails.
 * Nothing here invents ads.
 */
import { createClient } from '@supabase/supabase-js'
import { assertTeam } from './hostingData.js'

const CACHE_MS = 10 * 60 * 1000
const cache = new Map()
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export const TIKTOK_REASON = 'Not connected yet - needs TikTok Commercial Content API research access'

export const SEED_COMPETITORS = [
  {
    id: 'power-digital',
    name: 'Power Digital',
    domain: 'powerdigitalmarketing.com',
    tag: 'Digital marketing',
    homepage: 'https://powerdigitalmarketing.com/',
    facebookUrl: 'https://www.facebook.com/PowerDigitalMarketing/',
    linkedinUrl: null,
  },
  {
    id: 'kreative-webworks',
    name: 'Kreative Webworks',
    domain: 'kreativewebworks.com',
    tag: 'Schools',
    homepage: 'https://www.kreativewebworks.com/',
    facebookUrl: 'https://www.facebook.com/KreativeWebworks',
    linkedinUrl: 'https://www.linkedin.com/company/kreativewebworks/',
  },
]

export function normalizeDomain(value) {
  const raw = String(value || '').trim().toLowerCase()
  if (!raw) return ''
  const withoutProtocol = raw.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '')
  const host = withoutProtocol.split(/[/?#]/)[0]
  return host.includes('.') ? host : ''
}

function day(value) {
  if (!value) return null
  const time = value instanceof Date ? value.getTime() : Date.parse(value)
  if (!Number.isFinite(time)) return null
  return new Date(time).toISOString().slice(0, 10)
}

function unixDay(seconds) {
  const n = Number(seconds)
  if (!Number.isFinite(n) || n < 1000000000) return null
  return new Date(n * 1000).toISOString().slice(0, 10)
}

export function runLengthDays(startedAt, endedAt, now = new Date()) {
  const start = startedAt ? Date.parse(startedAt) : NaN
  if (!Number.isFinite(start)) return null
  const end = endedAt ? Date.parse(endedAt) : now.getTime()
  if (!Number.isFinite(end) || end < start) return null
  return Math.max(0, Math.round((end - start) / 86400000))
}

function ad(fields) {
  const startedAt = day(fields.startedAt)
  const endedAt = day(fields.endedAt)
  return {
    id: String(fields.id || ''),
    platform: fields.platform,
    advertiser: fields.advertiser || null,
    copy: fields.copy || null,
    cta: fields.cta || null,
    creativeUrl: fields.creativeUrl || null,
    startedAt,
    endedAt,
    active: fields.active === true,
    libraryUrl: fields.libraryUrl || null,
    runDays: runLengthDays(startedAt, endedAt),
  }
}

export function parseGoogleTransparency(payload, domain) {
  const rows = Array.isArray(payload?.['1']) ? payload['1'] : []
  const ads = []
  for (const row of rows) {
    const advertiserId = row?.['1']
    const creativeId = row?.['2']
    if (!creativeId) continue
    const html = row?.['3']?.['3']?.['2'] || ''
    const image = /src="([^"]+)"/.exec(html)?.[1] || null
    const startedAt = unixDay(row?.['6']?.['1'])
    const endedAt = unixDay(row?.['7']?.['1'])
    const advertiser = row?.['12'] || null
    const matchedDomain = row?.['14'] || domain || null
    const recent = endedAt ? Date.now() - Date.parse(endedAt) < 8 * 86400000 : false
    ads.push(ad({
      id: `google:${creativeId}`,
      platform: 'google',
      advertiser,
      copy: null,
      cta: null,
      creativeUrl: image,
      startedAt,
      endedAt,
      active: recent,
      libraryUrl: advertiserId
        ? `https://adstransparency.google.com/advertiser/${advertiserId}/creative/${creativeId}?region=anywhere`
        : `https://adstransparency.google.com/?region=anywhere&domain=${encodeURIComponent(matchedDomain || '')}`,
    }))
  }
  return ads
}

function unavailable(platform, reason, matched = null) {
  return { platform, status: 'unavailable', reason, ads: [], matched }
}

function ok(platform, ads, matched) {
  return { platform, status: ads.length ? 'ok' : 'empty', reason: ads.length ? null : 'No ads returned for this advertiser.', ads, matched }
}

async function readText(response) {
  try {
    return await response.text()
  } catch {
    return ''
  }
}

export async function searchGoogleTransparency(domain, { fetchImpl = fetch, limit = 40 } = {}) {
  const host = normalizeDomain(domain)
  if (!host) return unavailable('google', 'A domain is required to search Google Ads Transparency Center.')
  let response
  try {
    response = await fetchImpl('https://adstransparency.google.com/anji/_/rpc/SearchService/SearchCreatives?authuser=', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': UA,
        origin: 'https://adstransparency.google.com',
        referer: 'https://adstransparency.google.com/',
      },
      body: new URLSearchParams({ 'f.req': JSON.stringify({ 2: limit, 3: { 12: { 1: host } }, 7: { 1: 1 } }) }),
    })
  } catch {
    return unavailable('google', 'Google Ads Transparency Center could not be reached.', { domain: host })
  }
  if (!response.ok) return unavailable('google', `Google Ads Transparency Center returned HTTP ${response.status}.`, { domain: host })
  let payload
  try {
    payload = JSON.parse(await readText(response))
  } catch {
    return unavailable('google', 'Google Ads Transparency Center returned a response that could not be read.', { domain: host })
  }
  const ads = parseGoogleTransparency(payload, host)
  const advertiser = ads.find((row) => row.advertiser)?.advertiser || null
  return { ...ok('google', ads, { domain: host, advertiser }), source: 'google-ads-transparency' }
}

function metaAdsFromHtml(html, query) {
  const ads = []
  const seen = new Set()
  const idPattern = /"ad_archive_id"\s*:\s*"(\d+)"/g
  let match = idPattern.exec(html)
  while (match) {
    const id = match[1]
    if (!seen.has(id)) {
      seen.add(id)
      const window = html.slice(Math.max(0, match.index - 400), match.index + 1200)
      const page = /"page_name"\s*:\s*"([^"\\]+)"/.exec(window)?.[1] || null
      const body = /"body"\s*:\s*\{"text"\s*:\s*"([^"\\]*)"/.exec(window)?.[1] || null
      const image = /"resized_image_url"\s*:\s*"([^"\\]+)"/.exec(window)?.[1] || /"original_image_url"\s*:\s*"([^"\\]+)"/.exec(window)?.[1] || null
      const start = /"start_date"\s*:\s*(\d+)/.exec(window)?.[1]
      const end = /"end_date"\s*:\s*(\d+)/.exec(window)?.[1]
      const active = /"is_active"\s*:\s*(true|false)/.exec(window)?.[1] === 'true'
      ads.push(ad({
        id: `meta:${id}`,
        platform: 'meta',
        advertiser: page,
        copy: body ? body.replace(/\\n/g, '\n') : null,
        creativeUrl: image ? image.replace(/\\u0026/g, '&').replace(/\\\//g, '/') : null,
        startedAt: unixDay(start),
        endedAt: unixDay(end),
        active,
        libraryUrl: `https://www.facebook.com/ads/library/?id=${id}`,
      }))
    }
    match = idPattern.exec(html)
    if (ads.length >= 30) break
  }
  return ads.map((row) => ({ ...row, query }))
}

export async function searchMetaLibrary({ name, domain }, { fetchImpl = fetch } = {}) {
  const query = domain || name
  if (!query) return unavailable('meta', 'A name or domain is required to search the Meta Ad Library.')
  const url = `https://www.facebook.com/ads/library/?active_status=all&ad_type=all&country=US&q=${encodeURIComponent(query)}&search_type=keyword_unordered&media_type=all`
  let response
  try {
    response = await fetchImpl(url, { headers: { 'user-agent': UA, accept: 'text/html' } })
  } catch {
    return unavailable('meta', 'Meta Ad Library could not be reached.', { query })
  }
  const html = await readText(response)
  if (!response.ok) {
    return unavailable('meta', `Meta Ad Library returned HTTP ${response.status}. The public page is source unavailable from this server.`, { query, libraryUrl: url })
  }
  if (/log in|login/i.test(html.slice(0, 500)) && !html.includes('ad_archive_id')) {
    return unavailable('meta', 'Meta Ad Library asked for a login, so no ads were read.', { query, libraryUrl: url })
  }
  return { ...ok('meta', metaAdsFromHtml(html, query), { query, libraryUrl: url }), source: 'meta-ad-library' }
}

function linkedInAdsFromHtml(html) {
  const ads = []
  const blocks = html.split(/ad-library-card|adLibraryCreative/i).slice(1, 21)
  for (const block of blocks) {
    const advertiser = /<(?:h2|h3)[^>]*>([^<]{2,120})<\/(?:h2|h3)>/i.exec(block)?.[1]?.trim()
    const copy = /<p[^>]*>([^<]{8,400})<\/p>/i.exec(block)?.[1]?.trim()
    const href = /href="(https:\/\/www\.linkedin\.com\/ad-library\/detail\/[^"]+)"/.exec(block)?.[1]
    if (!advertiser && !copy) continue
    ads.push(ad({
      id: `linkedin:${href || ads.length}`,
      platform: 'linkedin',
      advertiser: advertiser || null,
      copy: copy || null,
      libraryUrl: href || null,
      active: /active/i.test(block),
    }))
  }
  return ads
}

export async function searchLinkedInLibrary({ name, domain }, { fetchImpl = fetch } = {}) {
  const keyword = name || domain
  if (!keyword) return unavailable('linkedin', 'A name or domain is required to search the LinkedIn Ad Library.')
  const url = `https://www.linkedin.com/ad-library/search?keyword=${encodeURIComponent(keyword)}`
  let response
  try {
    response = await fetchImpl(url, { headers: { 'user-agent': UA, accept: 'text/html' } })
  } catch {
    return unavailable('linkedin', 'LinkedIn Ad Library could not be reached.', { keyword })
  }
  const html = await readText(response)
  if (!response.ok || /Attention Required|cf-error|cloudflare/i.test(html.slice(0, 800))) {
    return unavailable('linkedin', `LinkedIn Ad Library is source unavailable from this server${response.ok ? '' : ` (HTTP ${response.status})`}.`, { keyword, libraryUrl: url })
  }
  return { ...ok('linkedin', linkedInAdsFromHtml(html), { keyword, libraryUrl: url }), source: 'linkedin-ad-library' }
}

export function tiktokUnavailable() {
  return { platform: 'tiktok', status: 'not_connected', reason: TIKTOK_REASON, ads: [], matched: null, source: null }
}

async function scrapeCreators(env, path, params, fetchImpl) {
  const key = env?.SCRAPECREATORS_API_KEY
  if (!key) return null
  const url = new URL(`https://api.scrapecreators.com${path}`)
  for (const [name, value] of Object.entries(params)) {
    if (value != null && value !== '') url.searchParams.set(name, String(value))
  }
  const response = await fetchImpl(url, { headers: { 'x-api-key': key, accept: 'application/json' } })
  if (!response.ok) {
    const error = new Error(`ScrapeCreators returned HTTP ${response.status}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

async function optionalScrapeCreators(env, kind, query, fetchImpl) {
  if (!env?.SCRAPECREATORS_API_KEY) return null
  try {
    if (kind === 'google') {
      const payload = await scrapeCreators(env, '/v1/google/company/ads', { domain: query.domain, get_ad_details: 'true' }, fetchImpl)
      const rows = Array.isArray(payload?.ads) ? payload.ads : []
      const ads = rows.filter((row) => row?.creativeId || row?.adUrl).map((row) => ad({
        id: `google:${row.creativeId || row.adUrl}`,
        platform: 'google',
        advertiser: row.advertiserName || null,
        copy: [row.variations?.[0]?.headline, row.variations?.[0]?.description].filter(Boolean).join(' — ') || null,
        cta: null,
        creativeUrl: row.imageUrl || row.variations?.[0]?.imageUrl || null,
        startedAt: row.firstShown,
        endedAt: row.lastShown,
        active: row.lastShown ? Date.now() - Date.parse(row.lastShown) < 8 * 86400000 : false,
        libraryUrl: row.url || row.adUrl || null,
      }))
      return { ...ok('google', ads, { domain: query.domain }), source: 'scrapecreators' }
    }
    const payload = await scrapeCreators(env, '/v1/facebook/adLibrary/company/ads', { companyName: query.name || query.domain, status: 'ALL' }, fetchImpl)
    const rows = Array.isArray(payload?.results) ? payload.results : []
    const ads = rows.filter((row) => row?.ad_archive_id || row?.adid).map((row) => ad({
      id: `meta:${row.ad_archive_id || row.adid}`,
      platform: 'meta',
      advertiser: row.page_name || null,
      copy: row.snapshot?.body?.text || row.snapshot?.cards?.[0]?.body || null,
      cta: row.snapshot?.cta_text || null,
      creativeUrl: row.snapshot?.images?.[0]?.resized_image_url || row.snapshot?.videos?.[0]?.video_preview_image_url || null,
      startedAt: unixDay(row.start_date),
      endedAt: unixDay(row.end_date),
      active: row.is_active === true,
      libraryUrl: `https://www.facebook.com/ads/library/?id=${row.ad_archive_id || row.adid}`,
    }))
    return { ...ok('meta', ads, { query: query.name || query.domain }), source: 'scrapecreators' }
  } catch (error) {
    return { failed: true, reason: error.message || 'ScrapeCreators request failed' }
  }
}

export async function loadCompetitorAds(query, env = {}, options = {}) {
  const fetchImpl = options.fetchImpl || fetch
  const now = options.now || new Date()
  const domain = normalizeDomain(query.domain)
  const name = String(query.name || '').trim()
  const key = `${domain}|${name.toLowerCase()}`
  const hit = cache.get(key)
  if (!options.fresh && hit && now.getTime() - hit.at < CACHE_MS) {
    return { ...hit.body, cached: true }
  }
  const [googlePaid, metaPaid, googlePublic, metaPublic, linkedin] = await Promise.all([
    optionalScrapeCreators(env, 'google', { domain, name }, fetchImpl),
    optionalScrapeCreators(env, 'meta', { domain, name }, fetchImpl),
    searchGoogleTransparency(domain, { fetchImpl }),
    searchMetaLibrary({ name, domain }, { fetchImpl }),
    searchLinkedInLibrary({ name, domain }, { fetchImpl }),
  ])
  const google = googlePaid && !googlePaid.failed && googlePaid.ads?.length ? googlePaid : googlePublic
  const meta = metaPaid && !metaPaid.failed && metaPaid.ads?.length ? metaPaid : metaPublic
  if (googlePaid?.failed) google.note = googlePaid.reason
  if (metaPaid?.failed) meta.note = metaPaid.reason
  const platforms = { google, meta, linkedin, tiktok: tiktokUnavailable() }
  const ads = [...google.ads, ...meta.ads, ...linkedin.ads]
  const body = {
    competitor: {
      name: name || google.matched?.advertiser || domain,
      domain,
      tag: query.tag || null,
      homepage: query.homepage || (domain ? `https://${domain}/` : null),
      facebookUrl: query.facebookUrl || null,
      linkedinUrl: query.linkedinUrl || null,
    },
    platforms,
    ads,
    fetchedAt: now.toISOString(),
    cached: false,
  }
  cache.set(key, { at: now.getTime(), body })
  return body
}

function watchClient(env, token) {
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL
  const anon = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY
  if (!url || !anon || !token) return null
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}

function rowToCompetitor(row) {
  return {
    id: row.id,
    name: row.name,
    domain: row.domain,
    tag: row.tag,
    homepage: row.homepage,
    facebookUrl: row.facebook_url,
    linkedinUrl: row.linkedin_url,
  }
}

export async function listCompetitors(env, token) {
  const gate = await assertTeam(env, token)
  if (!gate.ok) return { status: gate.status, body: { error: gate.error } }
  const client = watchClient(env, token)
  if (!client) return { status: 200, body: { storage: 'seed', competitors: SEED_COMPETITORS } }
  const { data, error } = await client.from('competitor_watchlist').select('*').order('name')
  if (error) return { status: 200, body: { storage: 'seed', competitors: SEED_COMPETITORS, warning: 'Saved list is unavailable, showing the built-in competitors.' } }
  const present = new Set((data || []).map((row) => row.id))
  const missing = SEED_COMPETITORS.filter((seed) => !present.has(seed.id))
  for (const seed of missing) {
    await client.from('competitor_watchlist').insert({
      id: seed.id,
      name: seed.name,
      domain: seed.domain,
      tag: seed.tag,
      homepage: seed.homepage,
      facebook_url: seed.facebookUrl,
      linkedin_url: seed.linkedinUrl,
    })
  }
  const { data: rows } = await client.from('competitor_watchlist').select('*').order('name')
  const competitors = (rows || data || []).map(rowToCompetitor)
  const merged = competitors.length ? competitors : SEED_COMPETITORS
  return { status: 200, body: { storage: 'supabase', competitors: merged } }
}

export async function saveCompetitor(env, token, input) {
  const gate = await assertTeam(env, token)
  if (!gate.ok) return { status: gate.status, body: { error: gate.error } }
  const name = String(input?.name || '').trim()
  const domain = normalizeDomain(input?.domain)
  if (!name || !domain) return { status: 400, body: { error: 'Name and domain are required.' } }
  const client = watchClient(env, token)
  const row = {
    id: domain.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name,
    domain,
    tag: String(input?.tag || '').trim() || null,
    homepage: `https://${domain}/`,
    facebook_url: null,
    linkedin_url: null,
  }
  if (!client) return { status: 200, body: { storage: 'seed', competitor: { ...row, facebookUrl: null, linkedinUrl: null } } }
  const { error } = await client.from('competitor_watchlist').upsert(row)
  if (error) return { status: 502, body: { error: 'Could not save that competitor.' } }
  return { status: 200, body: { storage: 'supabase', competitor: rowToCompetitor(row) } }
}

export async function removeCompetitor(env, token, id) {
  const gate = await assertTeam(env, token)
  if (!gate.ok) return { status: gate.status, body: { error: gate.error } }
  if (SEED_COMPETITORS.some((seed) => seed.id === id)) {
    return { status: 400, body: { error: 'The two seeded competitors stay on the list.' } }
  }
  const client = watchClient(env, token)
  if (!client) return { status: 200, body: { removed: false } }
  const { error } = await client.from('competitor_watchlist').delete().eq('id', id)
  if (error) return { status: 502, body: { error: 'Could not remove that competitor.' } }
  return { status: 200, body: { removed: true } }
}

export function clearCompetitorCache() {
  cache.clear()
}
