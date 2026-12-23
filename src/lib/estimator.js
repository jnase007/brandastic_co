export const TEAM_RATES = [
  { id: 'aimee', name: 'Aimee McAfee', type: 'employee', rate: 40.64 },
  { id: 'carlos', name: 'Carlos Cerda', type: 'contractor', rate: 100 },
  { id: 'chloe', name: 'Chloe Uyehara', type: 'employee', rate: 30.96 },
  { id: 'cj', name: 'CJ Williams', type: 'contractor', rate: 60 },
  { id: 'clara', name: 'Clara', type: 'contractor', rate: 25 },
  { id: 'cory', name: 'Cory', type: 'contractor', rate: 75 },
  { id: 'jonathan', name: 'Jonathan', type: 'contractor', rate: 25 },
  { id: 'justin', name: 'Justin Nassie', type: 'employee', rate: 83.9 },
  { id: 'maxwell', name: 'Maxwell Gilbert', type: 'employee', rate: 42.12 },
  { id: 'megan', name: 'Megan Hahn', type: 'contractor', rate: 85 },
  { id: 'quentin', name: 'Quentin Dietz', type: 'contractor', rate: 100 },
  { id: 'samantha', name: "Samantha O'Leary", type: 'employee', rate: 57.46 },
  { id: 'sandy', name: 'Sandy Ortiz', type: 'employee', rate: 63.7 },
  { id: 'stacy', name: 'Stacy Williams', type: 'employee', rate: 45.19 },
  { id: 'melissa', name: 'Melissa', type: 'contractor', rate: 140 },
  { id: 'unassigned', name: 'Unassigned / Blended', type: 'contractor', rate: 50 },
]

export const SERVICES = [
  { id: 'gads', category: 'Paid Media', channel: 'paid', name: 'Google Ads management', low: 10, typical: 12, high: 20, min: 10, role: 'samantha', bullet: 'Google Ads campaign management, optimization, and budget stewardship', hint: 'Plan at least 10 hrs a month' },
  { id: 'psocial', category: 'Paid Media', channel: 'paid', name: 'Paid Social (Meta & LinkedIn)', low: 10, typical: 10, high: 16, min: 10, role: 'jonathan', bullet: 'Paid social campaigns on Meta and LinkedIn with ongoing creative testing', hint: 'Plan at least 10 hrs a month' },
  { id: 'organicStrategy', category: 'Organic Social & Creative', channel: 'social', name: 'Organic Social Strategy, Copy & Scheduling', low: 4, typical: 6, high: 10, role: 'chloe', bullet: 'Organic social strategy, copy, and scheduling, including the content planner', hint: 'Covers Content Planner, social copy/creative, and scheduling' },
  { id: 'organicDesign', category: 'Organic Social & Creative', channel: 'social', name: 'Organic Social Design', low: 5, typical: 8, high: 14, role: 'maxwell', bullet: 'Organic social design, including the social design deck, posts, reels, carousels, graphics, and photo editing', hint: 'Covers social design deck, posts, reels, carousels, graphics, and photo editing. Excludes email/newsletter design' },
  { id: 'techseo', category: 'SEO, Local & AI Search', channel: 'seo', name: 'Technical & on-page SEO', low: 1, typical: 2, high: 4, role: 'maxwell', bullet: 'Technical and on-page SEO improvements' },
  { id: 'blogseo', category: 'SEO, Local & AI Search', channel: 'seo', name: 'Content / blog SEO', low: 6, typical: 8, high: 11, role: 'chloe', bullet: 'Search-optimized content and blog articles' },
  { id: 'gbp', category: 'SEO, Local & AI Search', channel: 'seo', name: 'Google Business Profile', low: 1, typical: 1, high: 3, role: 'maxwell', bullet: 'Google Business Profile updates and local visibility' },
  { id: 'aiseo', category: 'SEO, Local & AI Search', channel: 'seo', name: 'AI Search / GEO visibility', low: 2, typical: 3, high: 6, role: 'samantha', bullet: 'AI search visibility so your brand is recommended in AI answers' },
  { id: 'emailcamp', category: 'Email / SMS & Lifecycle', channel: 'email', name: 'Email / Newsletter', low: 3, typical: 5, high: 8, role: 'chloe', bullet: 'Monthly email and newsletter copy, design, build, and send', hint: 'Covers monthly email/newsletter copy, email design, build, and send for 1–2 emails/mo. Weekly email programs run ~18 hrs/mo' },
  { id: 'flows', category: 'Email / SMS & Lifecycle', channel: 'email', name: 'Automated flows & SMS', low: 1, typical: 2, high: 4, role: 'chloe', bullet: 'Automated email and SMS follow-up flows' },
  { id: 'crm', category: 'Email / SMS & Lifecycle', channel: 'email', name: 'CRM & list management', low: 1, typical: 2, high: 4, role: 'chloe', bullet: 'CRM, list, and segmentation management' },
  { id: 'reporting', category: 'Account Management & Reporting', channel: 'account', name: 'Monthly reporting', low: 2, typical: 2, high: 4, role: 'aimee', bullet: 'Monthly performance reporting with insights and next steps' },
  { id: 'calls', category: 'Account Management & Reporting', channel: 'account', name: 'Client calls & check-ins', low: 2, typical: 3, high: 6, role: 'aimee', bullet: 'Regular strategy calls and review check-ins', hint: 'Plan 2–6 hrs a month for strategy calls, check-ins, prep, and recap' },
  { id: 'strategy', category: 'Account Management & Reporting', channel: 'account', name: 'Strategy check-ins', low: 1, typical: 2, high: 3, role: 'stacy', bullet: 'Ongoing strategy guidance and roadmap updates' },
]

export const LANDING_MONTHLY = {
  id: 'landing', category: 'Landing Pages', channel: 'landing', name: 'Landing pages (monthly)', low: 2, typical: 3, high: 5, role: 'maxwell',
  bullet: 'Campaign landing page design, development, and web design suggestions', hint: 'Plan 2–5 hrs a month',
}

export const PHOTOSHOOTS = {
  id: 'photoshoots', category: 'Photoshoots', channel: 'landing', name: 'Photoshoots', low: 8, typical: 8, high: 8, role: 'maxwell',
  bullet: 'Professional photoshoots to keep your content fresh, one shoot per quarter', hint: '1 photoshoot per quarter (24 hrs/quarter, averaged to 8 hrs/mo)',
}

export const ALL_SERVICES = [...SERVICES, LANDING_MONTHLY, PHOTOSHOOTS]

export const LEGACY_ORGANIC_ID = 'organic'
export const ORGANIC_STRATEGY_ID = 'organicStrategy'
export const ORGANIC_DESIGN_ID = 'organicDesign'

export const ASSUMPTIONS = {
  monthlyOverhead: 40000,
  hoursBase: 738,
  addClientToBase: false,
  targetMargin: 42.8,
  floor: 7500,
  billingRate: 175,
  mtmRate: 200,
  pmPct: 20,
  pmRole: 'aimee',
  enforceFloor: true,
}

export const PRESETS = [
  { id: 'growth', label: 'Growth Multi-Channel', lines: { gads: 10, psocial: 10, organicStrategy: 6, organicDesign: 8, gbp: 1, reporting: 2, calls: 3 } },
  {
    id: 'enclave', label: 'Full-Service (Enclave V2)',
    lines: { gads: 10, psocial: 10, organicStrategy: 10, organicDesign: 13, gbp: 1, aiseo: 2, reporting: 2, calls: 6 },
  },
  { id: 'blank', label: 'Blank / Custom', lines: {} },
]

export const blankItem = (id) => ({ id, name: '', hours: '', qty: '', role: 'unassigned' })

export const num = (s) => {
  const n = Number(String(s).replace(/[$,%\s]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export const money = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US')
export const money2 = (n) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const hrs = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
export const pct = (n) => n.toFixed(1) + '%'

function splitLegacyOrganicHours(rawHours) {
  const total = num(rawHours)
  if (!(total > 0) || total === 12) return { strategy: 6, design: 8 }
  const strategy = Math.round(((total * 6) / 14) * 10) / 10
  const design = Math.round((total - strategy) * 10) / 10
  return { strategy, design }
}

export function migrateEstimatorLines(lines) {
  if (!lines || typeof lines !== 'object' || !lines[LEGACY_ORGANIC_ID]) return lines
  const next = { ...lines }
  const legacy = next[LEGACY_ORGANIC_ID]
  delete next[LEGACY_ORGANIC_ID]
  if (next[ORGANIC_STRATEGY_ID] || next[ORGANIC_DESIGN_ID]) return next
  const split = splitLegacyOrganicHours(legacy?.hours)
  const on = Boolean(legacy?.on)
  next[ORGANIC_STRATEGY_ID] = { on, hours: String(split.strategy), role: 'chloe' }
  next[ORGANIC_DESIGN_ID] = { on, hours: String(split.design), role: 'maxwell' }
  return next
}

export function buildLines(preset) {
  const p = PRESETS.find((x) => x.id === preset) ?? PRESETS[2]
  const out = {}
  for (const s of ALL_SERVICES) {
    const h = p.lines[s.id]
    out[s.id] = { on: h != null, hours: String(h ?? s.typical), role: s.role }
  }
  return out
}

export function qtyOf(it) {
  return it.qty.trim() === '' ? (num(it.hours) > 0 ? 1 : 0) : num(it.qty)
}

export function itemHours(it) {
  return num(it.hours) * qtyOf(it)
}

export function rateOf(team, id) {
  const p = team.find((t) => t.id === id) ?? team.find((t) => t.id === 'unassigned')
  if (!p) return 0
  return p.rate
}

export function shortName(team, id) {
  const p = team.find((t) => t.id === id)
  if (!p) return id
  return p.id === 'unassigned' ? 'Unassigned' : p.name.split(' ')[0]
}

function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function firstToken(name) {
  return normalizeName(name).split(' ')[0] || ''
}

function slugId(name) {
  return normalizeName(name).replace(/\s+/g, '-') || 'person'
}

export function mergeLiveTeam(rows) {
  const unassigned = TEAM_RATES.find((p) => p.id === 'unassigned')
  if (!Array.isArray(rows) || rows.length === 0) return TEAM_RATES.map((p) => ({ ...p }))

  const usedFallback = new Set()
  const live = []
  for (const row of rows) {
    const name = String(row?.name || '').trim()
    if (!name || name.toLowerCase() === 'unassigned') continue
    const hourly = Number(row.hourly)
    const type = row.worker_type === 'contractor' || row.workerType === 'contractor' ? 'contractor' : 'employee'
    const exact = TEAM_RATES.find((p) => p.id !== 'unassigned' && normalizeName(p.name) === normalizeName(name))
    const first = TEAM_RATES.filter((p) => p.id !== 'unassigned' && firstToken(p.name) === firstToken(name))
    const fallback = exact || (first.length === 1 ? first[0] : null)
    if (fallback) usedFallback.add(fallback.id)
    live.push({
      id: fallback?.id || slugId(name),
      name,
      type,
      rate: Number.isFinite(hourly) && hourly > 0 ? hourly : (fallback?.rate ?? 50),
    })
  }

  for (const person of TEAM_RATES) {
    if (person.id === 'unassigned') continue
    if (!usedFallback.has(person.id) && !live.some((p) => p.id === person.id)) {
      live.push({ ...person })
    }
  }

  const liveUnassigned = rows.find((row) => String(row?.name || '').trim().toLowerCase() === 'unassigned')
  const liveRate = Number(liveUnassigned?.hourly)
  live.push({
    ...unassigned,
    rate: Number.isFinite(liveRate) && liveRate > 0 ? liveRate : unassigned.rate,
  })
  return live
}

export function liveAssumptions(base, { monthlyOverhead, hoursBase } = {}) {
  const next = { ...base }
  if (Number.isFinite(monthlyOverhead) && monthlyOverhead >= 0) next.monthlyOverhead = monthlyOverhead
  if (Number.isFinite(hoursBase) && hoursBase > 0) next.hoursBase = hoursBase
  return next
}

export function calculateEstimate({ lines, items, team, assumptions: a, term, override, pmRole }) {
  const annualRate = a.billingRate
  const mtmRate = a.mtmRate
  const termRate = term === 'annual' ? annualRate : mtmRate
  lines = migrateEstimatorLines(lines)

  const active = ALL_SERVICES.filter((s) => lines[s.id]?.on)
  let delivery = 0
  let labor = 0
  for (const s of active) {
    const h = num(lines[s.id].hours)
    delivery += h
    labor += h * rateOf(team, lines[s.id].role)
  }
  const pmHours = delivery * (a.pmPct / 100)
  const pmLabor = pmHours * rateOf(team, pmRole)
  const totalHours = delivery + pmHours

  let oneTimeHours = 0
  let oneTimeLabor = 0
  for (const it of items) {
    const h = itemHours(it)
    oneTimeHours += h
    oneTimeLabor += h * rateOf(team, it.role)
  }
  const oneTimePm = oneTimeHours * (a.pmPct / 100)
  const oneTimePmLabor = oneTimePm * rateOf(team, pmRole)

  const monthlyHours = totalHours
  const monthlyLabor = labor + pmLabor
  const base = a.hoursBase + (a.addClientToBase ? monthlyHours : 0)
  const overhead = base > 0 ? a.monthlyOverhead * (monthlyHours / base) : 0
  const totalCost = monthlyLabor + overhead

  const otBase = a.hoursBase + (a.addClientToBase ? oneTimeHours + oneTimePm : 0)
  const oneTimeOverhead = otBase > 0 ? a.monthlyOverhead * ((oneTimeHours + oneTimePm) / otBase) : 0
  const oneTimeCost = oneTimeLabor + oneTimePmLabor + oneTimeOverhead

  const channels = new Set(active.filter((s) => s.channel !== 'account' && s.channel !== 'landing').map((s) => s.channel))
  const multi = channels.size >= 2

  const hoursPriceAnnual = monthlyHours * annualRate
  const hoursPriceMtm = monthlyHours * mtmRate
  const hoursPrice = monthlyHours * termRate
  const target = a.targetMargin / 100
  const marginPrice = target < 1 ? totalCost / (1 - target) : 0
  const floorApplies = multi && a.enforceFloor
  const suggested = Math.max(hoursPrice, floorApplies ? a.floor : 0)
  const hasOverride = String(override || '').trim() !== ''
  const price = hasOverride ? num(override) : suggested

  const profit = price - totalCost
  const margin = price > 0 ? (profit / price) * 100 : 0
  const effective = monthlyHours > 0 ? price / monthlyHours : 0

  const rateRatio = annualRate > 0 ? mtmRate / annualRate : 1
  const annualPrice = term === 'annual' ? price : rateRatio > 0 ? price / rateRatio : price
  const mtmPrice = term === 'mtm' ? price : price * rateRatio

  const oneTimeHoursTotal = oneTimeHours + oneTimePm
  const oneTimePrice = oneTimeHoursTotal * termRate
  const oneTimeMarginPrice = target < 1 ? oneTimeCost / (1 - target) : 0

  return {
    active, delivery, pmHours, totalHours, monthlyHours, monthlyLabor, overhead, totalCost, effective,
    channels: channels.size, multi, hoursPrice, hoursPriceAnnual, hoursPriceMtm, marginPrice, suggested, price, hasOverride,
    profit, margin, annualPrice, mtmPrice, floorApplies,
    oneTimeHours: oneTimeHoursTotal, oneTimeLabor: oneTimeLabor + oneTimePmLabor, oneTimeOverhead, oneTimeCost, oneTimePrice, oneTimeMarginPrice,
    termRate, annualRate, mtmRate,
  }
}

export function collectGuardrails(lines) {
  const guardrails = []
  lines = migrateEstimatorLines(lines)
  for (const s of ALL_SERVICES) {
    const st = lines[s.id]
    if (!st?.on) continue
    const h = num(st.hours)
    if (s.min != null && h < s.min) guardrails.push(s.name + ': ' + hrs(h) + ' hrs is below the ' + s.min + ' hr/mo minimum.')
    else if (s.id === 'landing' && (h < s.low || h > s.high)) guardrails.push('Landing pages: ' + hrs(h) + ' hrs is outside the 2–5 hr/mo bucket.')
  }
  return guardrails
}

export function proposalBullets(active) {
  const bullets = []
  const seen = new Set()
  for (const s of active) {
    if (!seen.has(s.bullet)) {
      seen.add(s.bullet)
      bullets.push(s.bullet)
    }
  }
  if (active.some((s) => s.channel !== 'account')) bullets.push('Dedicated project management and a single point of contact')
  return bullets
}

export function oneTimeBullets(items) {
  return items
    .filter((it) => it.name.trim() !== '' && itemHours(it) > 0)
    .map((it) => it.name.trim() + (qtyOf(it) > 1 ? ' (' + qtyOf(it) + ')' : ''))
}

export function buildProposalText({ client, calc, items }) {
  const bullets = proposalBullets(calc.active)
  const extras = oneTimeBullets(items)
  const who = String(client || '').trim() ? String(client).trim() : 'Your Brand'
  return [
    'Marketing Proposal for ' + who,
    '',
    'Monthly Marketing Investment',
    '• Annual agreement: ' + money(calc.annualPrice) + '/month',
    '• Month-to-month: ' + money(calc.mtmPrice) + '/month',
    '• You save ' + money(calc.mtmPrice - calc.annualPrice) + '/month with an annual agreement',
    '',
    "What's included each month:",
    ...bullets.map((b) => '• ' + b),
    ...(extras.length ? ['', 'One-time setup: ' + money(calc.oneTimePrice), ...extras.map((b) => '• ' + b)] : []),
    '',
    'Ad spend, if any, is paid directly to the ad platforms and is not included.',
  ].join('\n')
}
