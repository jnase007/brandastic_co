// Email stays off unless COMPETITOR_AD_EMAIL_ALERTS=true.
// Nothing in the app schedules a pull. storeCompetitorSnapshots is the
// write hook a future pull can call; it does not run on its own.

export const NEW_AD_EMAIL_TO = 'justin@brandastic.com'
export const NEW_AD_EMAIL_FROM = 'Brandastic <alerts@brandastic.co>'

export function competitorAdEmailEnabled(env = {}) {
  return String(env.COMPETITOR_AD_EMAIL_ALERTS || '').trim().toLowerCase() === 'true'
}

export async function maybeSendNewAdDigest(env = {}, ads = [], { fetchImpl = fetch } = {}) {
  if (!competitorAdEmailEnabled(env)) return { sent: false, reason: 'disabled' }
  const fresh = (ads || []).filter((row) => row && (row.ad_id || row.adId))
  if (!fresh.length) return { sent: false, reason: 'none' }
  if (!env.RESEND_API_KEY) return { sent: false, reason: 'no-key' }
  const items = fresh.slice(0, 20).map((row) => {
    const name = row.competitor_name || row.advertiser || 'Competitor'
    const headline = row.headline || row.body || row.copy || 'New ad'
    return `<li>${name} · ${row.platform || ''} · ${headline}</li>`
  }).join('')
  const extra = fresh.length > 20 ? `<p>And ${fresh.length - 20} more.</p>` : ''
  const idempotencyKey = `competitor-new-ads/${fresh.map((row) => `${row.platform}:${row.ad_id || row.adId}`).sort().join(',')}`.slice(0, 256)
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      from: NEW_AD_EMAIL_FROM,
      to: [NEW_AD_EMAIL_TO],
      subject: `${fresh.length} new competitor ad${fresh.length === 1 ? '' : 's'}`,
      html: `<p>New ads stored in competitor_ad_snapshots.</p><ul>${items}</ul>${extra}`,
    }),
  })
  if (!response?.ok) return { sent: false, reason: 'resend' }
  return { sent: true, count: fresh.length }
}

export async function storeCompetitorSnapshots(client, rows, env = {}, options = {}) {
  const incoming = (rows || []).filter((row) => row?.platform && row?.ad_id)
  if (!incoming.length) return { inserted: [], email: { sent: false, reason: 'none' } }
  const { data, error: readError } = await client.from('competitor_ad_snapshots').select('platform, ad_id')
  if (readError) return { inserted: [], email: { sent: false, reason: 'read' } }
  const known = new Set((data || []).map((row) => `${row.platform}:${row.ad_id}`))
  const inserted = incoming.filter((row) => !known.has(`${row.platform}:${row.ad_id}`))
  const payload = incoming.map((row) => {
    const copy = { ...row }
    delete copy.first_seen_at
    return copy
  })
  const { error } = await client.from('competitor_ad_snapshots').upsert(payload, { onConflict: 'platform,ad_id' })
  if (error) return { inserted: [], email: { sent: false, reason: 'write' } }
  const email = await maybeSendNewAdDigest(env, inserted, options)
  return { inserted, email }
}
