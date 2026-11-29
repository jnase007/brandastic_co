/* eslint-env node */
import { listCompetitors, removeCompetitor, saveCompetitor } from '../server/competitorAds.js'

function tokenFrom(req) {
  return String(req.headers.authorization || req.headers.Authorization || '').replace(/^Bearer\s+/i, '')
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  const token = tokenFrom(req)
  if (req.method === 'GET') {
    const result = await listCompetitors(process.env, token)
    res.status(result.status).json(result.body)
    return
  }
  if (req.method === 'POST') {
    const result = await saveCompetitor(process.env, token, req.body || {})
    res.status(result.status).json(result.body)
    return
  }
  if (req.method === 'DELETE') {
    const url = new URL(req.url || '/', 'http://localhost')
    const id = url.searchParams.get('id') || req.query?.id || req.body?.id
    const result = await removeCompetitor(process.env, token, String(id || ''))
    res.status(result.status).json(result.body)
    return
  }
  res.status(405).json({ error: 'method_not_allowed' })
}
