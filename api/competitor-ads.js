/* eslint-env node */
import { assertTeam } from '../server/hostingData.js'
import { loadCompetitorAds, SEED_COMPETITORS } from '../server/competitorAds.js'

function tokenFrom(req) {
  return String(req.headers.authorization || req.headers.Authorization || '').replace(/^Bearer\s+/i, '')
}

function read(req, name) {
  const url = new URL(req.url || '/', 'http://localhost')
  const fromUrl = url.searchParams.get(name)
  if (fromUrl) return fromUrl
  const value = req.query?.[name]
  if (Array.isArray(value)) return value[0] || ''
  return value == null ? '' : String(value)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' })
    return
  }
  const token = tokenFrom(req)
  const gate = await assertTeam(process.env, token)
  if (!gate.ok) {
    res.status(gate.status).json({ error: gate.error })
    return
  }
  const id = read(req, 'id')
  const seed = SEED_COMPETITORS.find((row) => row.id === id)
  const domain = read(req, 'domain') || seed?.domain || ''
  const name = read(req, 'name') || seed?.name || ''
  if (!domain && !name) {
    res.status(400).json({ error: 'Name or domain is required.' })
    return
  }
  const body = await loadCompetitorAds({
    domain,
    name,
    tag: read(req, 'tag') || seed?.tag || null,
    homepage: seed?.homepage || null,
    facebookUrl: seed?.facebookUrl || null,
    linkedinUrl: seed?.linkedinUrl || null,
  }, process.env, { token })
  res.status(200).json(body)
}
