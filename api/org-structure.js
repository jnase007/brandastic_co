/* eslint-env node */
import { assertHoursAccess } from '../server/teamAccess.js'
import { ORG_STRUCTURE_HTML } from '../server/orgStructureHtml.js'

function bearer(req) {
  return String(req.headers.authorization || req.headers.Authorization || '').replace(/^Bearer\s+/i, '')
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method_not_allowed' })
    return
  }
  const gate = await assertHoursAccess(process.env, bearer(req))
  if (!gate.ok) {
    res.status(gate.status).json({ error: gate.error })
    return
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.status(200).send(ORG_STRUCTURE_HTML)
}
