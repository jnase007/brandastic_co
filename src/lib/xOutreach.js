import { monthLabel } from './leads.js'

export const X_CHANNEL_IMPORT_PREFIX = 'x-channel|'

export function xProfileUrl(handleOrEmail) {
  const clean = String(handleOrEmail || '').trim().replace(/^@/, '')
  if (!clean || clean.includes('@') || clean.includes(' ')) return ''
  return `https://x.com/${clean}`
}

export function isXHandle(value) {
  return /^@[A-Za-z0-9_]{1,15}$/.test(String(value || '').trim())
}

export function xChannelLeadSeed() {
  return [
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}noah-cook`,
      source: 'X',
      first_contact_date: '2026-12-31',
      name: 'Noah Cook',
      company: 'Franks Motorcars',
      email: '@noahtrcook',
      notes: 'Replied publicly on X 12/31.',
      month: monthLabel('2026-12-31'),
      quality: 'Good Lead',
    },
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}dustin-kdr`,
      source: 'X',
      first_contact_date: '2026-12-24',
      name: 'Dustin',
      company: 'Big Rock Holdings / KDR Electrical Services',
      email: '@CoinCommoner',
      notes: 'DM blocked 12/31; no more outreach.',
      month: monthLabel('2026-12-24'),
      quality: 'Good Lead',
    },
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}tyler-harrington`,
      source: 'X',
      first_contact_date: '2026-12-30',
      name: 'Tyler Harrington',
      company: 'Koala Coolin (residential and commercial HVAC)',
      email: '@TyDHarrington',
      notes: 'Replied publicly on X 12/31.',
      month: monthLabel('2026-12-30'),
      quality: 'Good Lead',
    },
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}aizik-zimerman`,
      source: 'X',
      first_contact_date: '2026-12-29',
      name: 'Aizik Zimerman',
      company: 'J. Blanton Plumbing',
      email: '@AizikZimerman',
      notes: 'Not contacted yet.',
      month: monthLabel('2026-12-29'),
      quality: 'New lead',
    },
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}russell-kirk`,
      source: 'X',
      first_contact_date: '2026-12-24',
      name: 'Dr. Russell Kirk',
      company: 'Tennessee Implant and Oral Surgery',
      email: '@RussellKirkDDS',
      notes: 'Not contacted yet.',
      month: monthLabel('2026-12-24'),
      quality: 'New lead',
    },
    {
      import_key: `${X_CHANNEL_IMPORT_PREFIX}jacob-midoperation`,
      source: 'X',
      first_contact_date: '2026-12-14',
      name: 'Jacob',
      company: 'Unnamed manufacturer',
      email: '@midoperation',
      notes: 'Not contacted yet.',
      month: monthLabel('2026-12-14'),
      quality: 'New lead',
    },
  ]
}

export async function ensureXChannelLeads(supabase) {
  const seed = xChannelLeadSeed()
  const { data, error } = await supabase
    .from('sales_leads')
    .select('id, import_key, name, company, source')
  if (error) return { inserted: 0, error }
  const existingKeys = new Set((data || []).map((row) => row.import_key).filter(Boolean))
  const existingPeople = new Set(
    (data || [])
      .filter((row) => row.source === 'X')
      .map((row) => `${String(row.name || '').trim().toLowerCase()}|${String(row.company || '').trim().toLowerCase()}`)
  )
  const missing = seed.filter((lead) => {
    if (existingKeys.has(lead.import_key)) return false
    const person = `${lead.name.trim().toLowerCase()}|${lead.company.trim().toLowerCase()}`
    return !existingPeople.has(person)
  })
  if (!missing.length) return { inserted: 0 }
  const { error: insertError } = await supabase
    .from('sales_leads')
    .upsert(missing, { onConflict: 'import_key', ignoreDuplicates: true })
  return { inserted: insertError ? 0 : missing.length, error: insertError }
}
