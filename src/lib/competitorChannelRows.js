// Group real ad records into channel rows. Channels with no ads are omitted.

export function channelRows(ads, platforms) {
  const list = Array.isArray(ads) ? ads : []
  const order = (platforms || []).map((item) => item.id)
  const present = []
  for (const id of order) {
    if (list.some((row) => row.platform === id)) present.push(id)
  }
  for (const row of list) {
    if (row?.platform && !present.includes(row.platform)) present.push(row.platform)
  }
  return present.map((id) => ({
    id,
    ads: list.filter((row) => row.platform === id),
  }))
}

export function dateOnly(value) {
  const text = String(value || '')
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10)
  const time = Date.parse(text)
  if (!Number.isFinite(time)) return ''
  return new Date(time).toISOString().slice(0, 10)
}

export function adDateBasis(ad) {
  if (ad?.startedAt) return { date: dateOnly(ad.startedAt), basis: 'started' }
  if (ad?.firstSeenAt) return { date: dateOnly(ad.firstSeenAt), basis: 'first-seen' }
  return { date: '', basis: 'none' }
}

export function adDateLabel(ad) {
  const basis = adDateBasis(ad)
  if (basis.basis === 'started') return `Started ${basis.date}`
  if (basis.basis === 'first-seen') return `First seen ${basis.date}`
  return 'No start date'
}

export function startedRange(preset, { from = '', to = '', now = new Date() } = {}) {
  if (!preset || preset === 'any') return null
  const end = dateOnly(now)
  if (preset === 'custom') {
    if (!from && !to) return null
    return { start: from || '0000-01-01', end: to || end }
  }
  if (preset === 'year') return { start: `${now.getUTCFullYear()}-01-01`, end }
  const days = Number(preset)
  if (!Number.isFinite(days) || days < 1) return null
  const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1))
  return { start: startDate.toISOString().slice(0, 10), end }
}

export function adMatchesStartedRange(ad, range) {
  if (!range) return true
  const basis = adDateBasis(ad)
  if (!basis.date) return false
  return basis.date >= range.start && basis.date <= range.end
}

export function isNewAd(ad, seenAt) {
  if (!ad?.firstSeenAt || !seenAt) return false
  const seen = Date.parse(seenAt)
  const first = Date.parse(ad.firstSeenAt)
  return Number.isFinite(seen) && Number.isFinite(first) && first > seen
}

export function competitorTimelines(ads) {
  const byId = new Map()
  for (const ad of ads || []) {
    const id = ad.watchId || ad.watchName || ad.advertiser || 'unknown'
    const basis = adDateBasis(ad)
    const current = byId.get(id) || { id, name: ad.watchName || ad.advertiser || 'Competitor', first: '' }
    if (basis.date && (!current.first || basis.date < current.first)) current.first = basis.date
    byId.set(id, current)
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function filterChannelAds(ads, { competitorId = 'all', platform = 'all', activeOnly = false, started = null } = {}) {
  return (ads || []).filter((row) => {
    if (competitorId !== 'all' && row.watchId !== competitorId) return false
    if (platform !== 'all' && row.platform !== platform) return false
    if (activeOnly && !row.active) return false
    if (!adMatchesStartedRange(row, started)) return false
    return true
  })
}

export function adsEmptyMessage({ name = '', total = 0, visible = 0 } = {}) {
  if (visible > 0) return ''
  if (total === 0) return name ? `No ads pulled yet for ${name}.` : 'No ads pulled yet.'
  return 'No ads match these filters.'
}
