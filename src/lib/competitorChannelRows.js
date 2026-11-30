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

export function filterChannelAds(ads, { competitorId = 'all', platform = 'all', activeOnly = false } = {}) {
  return (ads || []).filter((row) => {
    if (competitorId !== 'all' && row.watchId !== competitorId) return false
    if (platform !== 'all' && row.platform !== platform) return false
    if (activeOnly && !row.active) return false
    return true
  })
}

export function adsEmptyMessage({ name = '', total = 0, visible = 0 } = {}) {
  if (visible > 0) return ''
  if (total === 0) return name ? `No ads pulled yet for ${name}.` : 'No ads pulled yet.'
  return 'No ads match these filters.'
}
