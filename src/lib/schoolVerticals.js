// Parse the school-vertical research CSVs. Counts stay as given; empty cells stay empty.

const TRADE_FIELDS = [
  ['vertical', 'vertical'],
  ['inst_total', 'instTotal'],
  ['inst_public', 'instPublic'],
  ['inst_nonprofit', 'instNonprofit'],
  ['inst_forprofit', 'instForprofit'],
  ['completions_total', 'completionsTotal'],
  ['comp_public', 'compPublic'],
  ['comp_nonprofit', 'compNonprofit'],
  ['comp_forprofit', 'compForprofit'],
  ['metric', 'metric'],
  ['marketing_spend', 'marketingSpend'],
  ['spend_reason', 'spendReason'],
  ['example_schools', 'exampleSchools'],
  ['brandastic_prior_work', 'brandasticPriorWork'],
  ['source', 'source'],
]

const NUMERIC_TRADE = new Set([
  'instTotal',
  'instPublic',
  'instNonprofit',
  'instForprofit',
  'completionsTotal',
  'compPublic',
  'compNonprofit',
  'compForprofit',
])

export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const source = String(text || '').replace(/^\uFEFF/, '')

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') {
      field += char
    }
  }
  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((cell) => String(cell).trim() !== ''))
}

function parseNumber(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return null
  const value = Number(text)
  return Number.isFinite(value) ? value : null
}

function rowsToObjects(text) {
  const [header, ...body] = parseCsv(text)
  if (!header) return []
  return body.map((cells) => {
    const record = {}
    header.forEach((key, index) => {
      record[key] = cells[index] ?? ''
    })
    return record
  })
}

export function parseTradeCsv(text) {
  return rowsToObjects(text).map((record) => {
    const row = {}
    TRADE_FIELDS.forEach(([source, key]) => {
      const raw = record[source] ?? ''
      row[key] = NUMERIC_TRADE.has(key) ? parseNumber(raw) : raw
    })
    return row
  })
}

export function parseTotalsCsv(text) {
  return rowsToObjects(text).map((record) => ({
    group: record.group ?? '',
    institutions: parseNumber(record.institutions),
    enrollment: parseNumber(record.enrollment_12mo_unduplicated_2023_24),
    source: record.source ?? '',
  }))
}

export function formatCount(value) {
  if (value == null || Number.isNaN(value)) return '—'
  const whole = Math.abs(value - Math.round(value)) < 1e-6
  const shown = whole ? Math.round(value) : value
  return shown.toLocaleString('en-US')
}

export function isHealthRollup(vertical) {
  return vertical.startsWith('ALL health professions') || vertical.startsWith('Health professions sub-bacc only')
}

export function headlineFrom(totals, verticals) {
  const core = totals.find((row) => row.group.startsWith('Private 2-yr'))
  const forProfit = totals.find((row) => row.group.trim().startsWith('of which for-profit 2-yr'))
  const health = verticals.find((row) => row.vertical.startsWith('ALL health professions'))
  if (!core || !forProfit || !health) return null
  return {
    privateSchools: core.institutions,
    students: core.enrollment,
    forProfitSchools: forProfit.institutions,
    forProfitStudents: forProfit.enrollment,
    healthSchools: health.instTotal,
    healthPublic: health.instPublic,
    healthNonprofit: health.instNonprofit,
    healthForProfit: health.instForprofit,
    healthPrivate: health.instNonprofit + health.instForprofit,
  }
}

export function chartVerticals(rows) {
  return rows
    .filter((row) => row.compForprofit != null && !isHealthRollup(row.vertical))
    .slice()
    .sort((a, b) => b.compForprofit - a.compForprofit)
}

export function collectUrls(text) {
  return String(text || '').match(/https?:\/\/[^\s)]+/g) || []
}

const URL_RE = /https?:\/\/[^\s)]+/g
const DOMAIN_RE = /\b((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[a-z0-9._~:/?#@!$&'*+,;=%-]*)?)/gi

function trimLink(value) {
  return value.replace(/[.,;:]+$/g, '')
}

export function linkParts(text) {
  const source = String(text || '')
  if (!source) return []
  const parts = []
  let last = 0
  for (const match of source.matchAll(URL_RE)) {
    if (match.index > last) parts.push(...domainParts(source.slice(last, match.index)))
    const href = trimLink(match[0])
    parts.push({ type: 'link', value: href, href })
    const trailing = match[0].slice(href.length)
    if (trailing) parts.push({ type: 'text', value: trailing })
    last = match.index + match[0].length
  }
  if (last < source.length) parts.push(...domainParts(source.slice(last)))
  return parts
}

function domainParts(text) {
  const parts = []
  let last = 0
  for (const match of text.matchAll(DOMAIN_RE)) {
    const hrefText = trimLink(match[1])
    if (!hrefText.includes('.')) continue
    const start = match.index + match[0].indexOf(match[1])
    if (start > last) parts.push({ type: 'text', value: text.slice(last, start) })
    parts.push({ type: 'link', value: hrefText, href: `https://${hrefText}` })
    last = start + hrefText.length
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) })
  return parts
}

const CIP_NOTE = /^(assoc|all levels|sub-bacc)\b/i

export function splitProgram(vertical) {
  const source = String(vertical || '')
  const match = source.match(/^(.*?)\s+\(([^)]+)\)\s*$/)
  if (!match) return { program: source, cip: '' }
  const inside = match[2].trim()
  if (!/^CIP\s+\d/i.test(inside) && !/^\d{2}\.\d/.test(inside)) {
    return { program: source, cip: '' }
  }
  return { program: match[1].trim(), cip: formatCip(inside) }
}

function formatCip(inside) {
  const body = inside.replace(/^CIP\s+/i, '').trim()
  const range = body.match(/^(\d{2}\.\d{4})-\.(\d{4})$/)
  if (range) return `${range[1]}–${range[1].slice(0, 3)}${range[2]}`
  if (/^\d{2}\.\d{2}xx$/i.test(body)) return body

  const codes = []
  let family = ''
  body.split(',').map((part) => part.trim()).filter(Boolean).forEach((part) => {
    if (CIP_NOTE.test(part)) return
    if (/^\d{2}\.\d/.test(part)) {
      codes.push(part)
      family = part.slice(0, 3)
      return
    }
    if (/^\.\d{4}$/.test(part) && family) {
      codes.push(`${family}${part.slice(1)}`)
      return
    }
    if (/^\d{2}$/.test(part)) codes.push(part)
  })
  return codes.join(', ')
}

const IDEAL_PROGRAMS = new Set([
  'Registered nursing',
  'LPN/LVN',
  'Medical assisting',
  'Radiologic tech / imaging',
  'Dental assisting',
  'Massage therapy',
  'Acupuncture/Oriental med',
  'HVAC',
  'Welding',
  'Electrician',
  'Automotive/diesel/collision',
  'Aviation maintenance A&P/avionics',
])

const WHY_IT_MATTERS = {
  'ALL health professions': 'High tuition, year-round starts, big multi-campus chains',
  'Health professions sub-bacc only': 'Same as all health: high tuition, year-round starts, big chains',
  'Registered nursing': 'High-tuition programs and multi-state campus rollouts',
  'LPN/LVN': 'Core for-profit program with frequent cohorts',
  'Nursing assistant/CNA': 'Short programs under $2K, mostly public or employer-run',
  'Medical assisting': 'Highest for-profit volume in allied health',
  'Dental hygiene': 'High tuition, but seats are capped',
  'Dental assisting': 'For-profit-heavy short programs',
  'Radiologic tech / imaging': 'High-tuition imaging programs',
  'Surgical tech': 'Mid tuition, often bundled on multi-program campuses',
  'Pharmacy tech': 'Short, cheaper program inside multi-program campaigns',
  'Phlebotomy': 'Short and cheap, mostly public',
  'EMT/paramedic': '96% public or fire academies',
  'Massage therapy': 'For-profit-dominated, with lower tuition',
  'Acupuncture/Oriental med': 'Small market, graduate-level tuition',
  'Medical billing/coding/admin': 'Online-heavy, with national search competition',
  'Veterinary tech': 'Mixed public and for-profit, moderate tuition',
  HVAC: 'Public-company operators spending heavily on new campuses',
  Welding: 'Same operators; Tulsa Welding School is expanding to Atlanta in 2026',
  Electrician: 'Fast-growing for-profit programs',
  'Plumbing/pipefitting': 'Mostly union apprenticeships and public schools',
  'Automotive/diesel/collision': 'UTI and Lincoln are the biggest trade-school advertisers',
  'Motorcycle/marine': 'Niche, dominated by UTI',
  'Cosmetology/barber/esthetics/nails': 'Many for-profit schools, but most are small and low-tuition',
  'IT/cybersecurity/computing': 'Heavy search competition; many bootcamps are outside IPEDS',
  Culinary: 'Fewer for-profits after closures',
  'Aviation maintenance A&P/avionics': 'High tuition and a multi-campus national operator',
  'Pilot/flight': 'Programs over $100K; IPEDS misses most flight schools',
  'Truck/bus driver CDL': 'Low ticket ($3–10K) and often carrier-sponsored',
  'Court reporting': 'Tiny market',
  Paralegal: 'Mostly public, low lead value',
  'Real estate': 'Low ticket, but online providers buy a lot of search',
}

export function isIdealFit(program) {
  return IDEAL_PROGRAMS.has(program)
}

export function whyItMatters(program) {
  return WHY_IT_MATTERS[program] || ''
}

export function presentVertical(row) {
  const { program, cip } = splitProgram(row.vertical)
  return {
    ...row,
    program,
    cip,
    ideal: isIdealFit(program),
    why: whyItMatters(program),
  }
}

export const SPEND_COLORS = {
  Strong: '#059669',
  Medium: '#1644ED',
  'Weak-Medium': '#d97706',
  Weak: '#94a3b8',
}
