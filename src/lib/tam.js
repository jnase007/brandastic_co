import {
  calendarDaysUntil,
  isPastDue,
  isWebsiteRfp,
  rfpSector,
  rfpWorkTypes,
} from './rfps.js'
import { SIGN_OFF_STEPS, signoffCount } from './rfpProgress.js'

export const TAM_BLUE = '#0644ED'
export const TAM_SKY = '#40B4E5'

export const PURSUED_STATUSES = ['Reviewing', 'In progress', 'Submitted', 'Won', 'Lost']
export const MARKETING_FEE_FLOOR = 100000

export const DEFAULT_ASSUMPTIONS = {
  winRatePct: 15,
  shortlistRatePct: 40,
  hoursA: 40,
  hoursB: 24,
  hoursC: 8,
  bidsPerWeek: 1,
  teamHoursPerWeek: 40,
  avgAnnualRevenue: 100000,
  assumedArrivalsPerWeek: 8,
}

export const ASSUMPTION_FIELDS = [
  { key: 'winRatePct', label: 'Assumed win rate', suffix: '%', hint: 'Won ÷ submitted is not tracked yet' },
  { key: 'shortlistRatePct', label: 'Assumed shortlist / interview rate', suffix: '%', hint: 'Interview outcomes are not tracked' },
  { key: 'hoursA', label: 'Assumed hours per A-tier bid', suffix: 'hrs', hint: 'Hours per bid are not tracked' },
  { key: 'hoursB', label: 'Assumed hours per B-tier bid', suffix: 'hrs', hint: 'Hours per bid are not tracked' },
  { key: 'hoursC', label: 'Assumed hours per C-tier review', suffix: 'hrs', hint: 'Hours per bid are not tracked' },
  { key: 'bidsPerWeek', label: 'RFPs / week we choose to bid', suffix: '', hint: 'Planning input' },
  { key: 'teamHoursPerWeek', label: 'Team hours available for RFPs / week', suffix: 'hrs', hint: 'RFP hours are blank on team workflows' },
  { key: 'avgAnnualRevenue', label: 'Assumed new annual revenue per win', suffix: '$', hint: 'Used when a win has no recorded fee' },
  { key: 'assumedArrivalsPerWeek', label: 'Assumed new RFPs arriving / week', suffix: '', hint: 'Issued date is missing on most records' },
]

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
}

export function parseIssuedDate(rfp) {
  const blob = `${rfp?.scope || ''} ${rfp?.notes || ''}`
  const match = blob.match(/Issued\s+([A-Za-z]+)\.?\s+(\d{1,2}),\s+(\d{4})/i)
  if (!match) return null
  const month = MONTHS[match[1].toLowerCase()]
  const day = Number(match[2])
  const year = Number(match[3])
  if (!month || !day || !year) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function blobOf(rfp) {
  return [rfp?.value?.summary, rfp?.value?.detail, rfp?.notes, rfp?.scope].filter(Boolean).join(' ')
}

function moneyToNumber(raw, unit) {
  let n = Number(String(raw).replace(/,/g, ''))
  if (!Number.isFinite(n)) return null
  if (unit && /k/i.test(unit)) n *= 1000
  if (unit && /m/i.test(unit)) n *= 1e6
  return n
}

export function classifyMarketingBudget(rfp) {
  const types = rfpWorkTypes(rfp)
  if (!types.includes('marketing')) {
    return { status: 'n/a', label: 'Website RFP — $100K/yr fee rule does not apply', annual: null }
  }
  const source = rfp?.value?.source || ''
  const text = blobOf(rfp)
  const summary = String(rfp?.value?.summary || '')

  if (/agency fee share not broken out|agency fee share unknown|agency fees not stated|agency fees TBD/i.test(text)
    && source !== 'Brandastic bid') {
    return { status: 'unknown', label: 'Agency-fee share not broken out', annual: null }
  }

  if (source === 'Not disclosed' || ((/budget not disclosed|no budget stated|budget not stated|^not stated/i.test(summary)) && source !== 'Unconfirmed est.' && source !== 'Brandastic draft' && source !== 'Prior pool cap')) {
    return { status: 'unknown', label: 'Marketing budget not disclosed', annual: null }
  }

  if (source === 'Media only' || /fees TBD/i.test(summary)) {
    return { status: 'unknown', label: 'Media spend recorded; agency fees TBD', annual: null }
  }

  if (source === 'Unconfirmed est.') {
    if (/\$100K\+|\$100K\/yr|around \$100K|above \$100K|reach \$100K|exceed \$100K/i.test(text)) {
      return { status: 'possible', label: 'Unconfirmed estimate near or above $100K/yr', annual: null }
    }
    return { status: 'unknown', label: 'Unconfirmed estimate; agency fee not confirmed', annual: null }
  }

  if (/all-in/i.test(summary) || /all-in/i.test(text)) {
    return { status: 'unknown', label: 'All-in figure; agency-fee share not broken out', annual: null }
  }

  if (/incl\. media|including media|plus media/i.test(summary) && !/agency fee/i.test(summary)) {
    if (/likely under \$100K|under \$100K/i.test(text)) {
      return { status: 'fail', label: 'Stated cap includes media; notes say agency fee likely under $100K', annual: null }
    }
    if (/plus media/i.test(summary) && /\$150,000–\$200,000\/yr|\$150,000-\$200,000\/yr/.test(summary)) {
      return { status: 'pass', label: 'Official Q&A: $150K–$200K/yr plus media', annual: 150000 }
    }
    return { status: 'unknown', label: 'Stated budget likely includes media; agency fee not isolated', annual: null }
  }

  const feeYear = text.match(/\$?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(K|k|M|m)?\s*\/\s*yr[^\n]{0,40}agency fee/i)
    || text.match(/~\s*\$?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(K|k)?\s*\/yr est\. agency fees/i)
    || summary.match(/~\$([0-9.]+)K\/yr est\. agency fees/i)
  if (feeYear) {
    const annual = feeYear[0].includes('K') || feeYear[0].includes('k')
      ? moneyToNumber(feeYear[1], 'K')
      : moneyToNumber(feeYear[1], feeYear[2])
    if (annual != null) {
      const estimated = /est\.|estimated/i.test(text)
      if (source === 'Unconfirmed est.' || estimated) {
        return { status: annual >= MARKETING_FEE_FLOOR ? 'possible' : 'fail', label: `Estimated agency fees about $${Math.round(annual / 1000)}K/yr`, annual }
      }
      return {
        status: annual >= MARKETING_FEE_FLOOR ? 'pass' : 'fail',
        label: `Agency fees about $${Math.round(annual / 1000)}K/yr`,
        annual,
      }
    }
  }

  const threeYear = summary.match(/\$([0-9,.]+)K fees \/ 3 yrs/i)
  if (threeYear) {
    const annual = (Number(threeYear[1].replace(/,/g, '')) * 1000) / 3
    return {
      status: annual >= MARKETING_FEE_FLOOR ? 'pass' : 'fail',
      label: `Recorded fees annualize to about $${Math.round(annual / 1000)}K/yr`,
      annual,
    }
  }

  const yr1 = summary.match(/\$([0-9]+)K–\$([0-9]+)K Yr 1/i)
  if (yr1) {
    const high = Number(yr1[2]) * 1000
    return {
      status: high >= MARKETING_FEE_FLOOR ? 'possible' : 'fail',
      label: `Year-1 draft range tops out at $${yr1[2]}K`,
      annual: high,
    }
  }

  if (source === 'Brandastic draft' && /\$36K–\$108K\/yr/.test(summary)) {
    return { status: 'possible', label: 'Draft retainers $36K–$108K/yr; RFP budget not stated', annual: null }
  }

  if (source === 'Prior pool cap') {
    return { status: 'unknown', label: 'Prior pool cap recorded; this RFP budget not stated', annual: null }
  }

  if (source === 'Not disclosed') {
    return { status: 'unknown', label: 'Marketing budget not disclosed', annual: null }
  }

  return { status: 'unknown', label: summary || 'Budget not classified', annual: null }
}

export function classifyWordpress(rfp) {
  if (!isWebsiteRfp(rfp)) {
    return { status: 'n/a', label: 'Not a website RFP' }
  }
  if (rfp.platform === 'wordpress') return { status: 'pass', label: 'WordPress required' }
  if (rfp.platform === 'open') return { status: 'possible', label: 'CMS of our choice — WordPress allowed, not required' }
  if (rfp.platform === 'other') return { status: 'fail', label: `Requires ${rfp.requiredPlatform || 'another platform'}` }
  return { status: 'unknown', label: 'Platform not stated' }
}

export function confirmedFit(rfp) {
  const wp = classifyWordpress(rfp)
  const budget = classifyMarketingBudget(rfp)
  const website = isWebsiteRfp(rfp)
  const marketing = rfpWorkTypes(rfp).includes('marketing')

  if (website && wp.status === 'fail') return { fit: false, bandHint: 'C', reason: wp.label }
  if (marketing && budget.status === 'fail' && !website) return { fit: false, bandHint: 'C', reason: budget.label }

  if (website && marketing) {
    if (wp.status === 'pass' && (budget.status === 'pass' || budget.status === 'n/a')) {
      return { fit: true, bandHint: 'A', reason: 'WordPress required and marketing fee bar met' }
    }
    if (wp.status === 'pass') {
      return { fit: false, possible: true, bandHint: 'B', reason: `WordPress required; ${budget.label}` }
    }
    return { fit: false, possible: wp.status === 'possible', bandHint: 'C', reason: `${wp.label}; ${budget.label}` }
  }

  if (website) {
    if (wp.status === 'pass') return { fit: true, bandHint: 'A', reason: 'WordPress required' }
    if (wp.status === 'possible') return { fit: false, possible: true, bandHint: 'B', reason: wp.label }
    return { fit: false, bandHint: 'C', reason: wp.label }
  }

  if (budget.status === 'pass') return { fit: true, bandHint: 'A', reason: budget.label }
  if (budget.status === 'possible') return { fit: false, possible: true, bandHint: 'B', reason: budget.label }
  return { fit: false, bandHint: 'C', reason: budget.label }
}

function wordpressPoints(rfp) {
  const wp = classifyWordpress(rfp)
  if (wp.status === 'n/a' || wp.status === 'pass') return 2
  if (wp.status === 'possible') return 1
  return 0
}

function budgetPoints(rfp) {
  const budget = classifyMarketingBudget(rfp)
  if (budget.status === 'n/a') return 2
  if (budget.status === 'pass') return 2
  if (budget.status === 'possible') return 1
  return 0
}

function pastPerformancePoints(rfp) {
  const fit = Number(rfp?.fit) || 0
  if (fit >= 4) return 2
  if (fit === 3) return 1
  return 0
}

function incumbentPoints(rfp) {
  const text = blobOf(rfp)
  if (/incumbent/i.test(text)) return 0
  return 1
}

function timePoints(rfp, now) {
  if (isPastDue(rfp, now)) return 0
  const days = calendarDaysUntil(rfp.dueDate, now)
  if (days >= 21) return 2
  if (days >= 10) return 1
  return 0
}

export function scoreRfp(rfp, now = new Date()) {
  const factors = {
    wordpress: wordpressPoints(rfp),
    budget: budgetPoints(rfp),
    pastPerformance: pastPerformancePoints(rfp),
    incumbent: incumbentPoints(rfp),
    time: timePoints(rfp, now),
  }
  const score = factors.wordpress + factors.budget + factors.pastPerformance + factors.incumbent + factors.time
  const gate = confirmedFit(rfp)
  let tier = 'C'
  if (gate.fit && score >= 7) tier = 'A'
  else if ((gate.fit || gate.possible) && score >= 5) tier = 'B'
  else if (gate.possible && score >= 4) tier = 'B'
  if (classifyWordpress(rfp).status === 'fail') tier = 'C'
  if (classifyMarketingBudget(rfp).status === 'fail' && !isWebsiteRfp(rfp)) tier = 'C'
  const owner = suggestedOwner(rfp, tier)
  return { score, tier, factors, gate, owner, proceed: tier === 'A' || tier === 'B' }
}

export function suggestedOwner(rfp, tier) {
  const status = rfp?.status
  if (status === 'Submitted' || status === 'Won' || status === 'Lost') return 'Justin'
  if (status === 'In progress' || status === 'Reviewing') {
    const signoff = rfp.signoff || {}
    const next = SIGN_OFF_STEPS.find((step) => !signoff[step.key])
    return next ? next.owner : 'Justin'
  }
  if (tier === 'C') return 'Melissa'
  return 'Melissa'
}

export function isPursued(rfp) {
  return PURSUED_STATUSES.includes(rfp?.status)
}

export function isSubmitted(rfp) {
  return rfp?.status === 'Submitted' || rfp?.status === 'Won' || rfp?.status === 'Lost' || Boolean(rfp?.dateSubmitted)
}

function pct(part, whole) {
  if (!whole) return 0
  return Math.round((part / whole) * 1000) / 10
}

function dropOff(from, to) {
  if (!from) return 0
  return Math.round(((from - to) / from) * 1000) / 10
}

export function observationWindow(rfps) {
  const issued = rfps.map(parseIssuedDate).filter(Boolean).sort()
  const dues = rfps.map((rfp) => rfp.dueDate).filter(Boolean).sort()
  return {
    issuedKnown: issued.length,
    issuedFirst: issued[0] || null,
    issuedLast: issued[issued.length - 1] || null,
    dueFirst: dues[0] || null,
    dueLast: dues[dues.length - 1] || null,
  }
}

export function arrivalsFromIssued(rfps, now = new Date()) {
  const dated = rfps
    .map((rfp) => ({ rfp, issued: parseIssuedDate(rfp) }))
    .filter((row) => row.issued)
  if (dated.length < 2) {
    return { known: dated.length, perDay: null, perWeek: null, spanDays: null }
  }
  const dates = dated.map((row) => row.issued).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const spanDays = Math.max(1, calendarDaysUntil(last, new Date(`${first}T12:00:00`)) * -1 || 1)
  const start = new Date(`${first}T12:00:00`)
  const end = new Date(`${last}T12:00:00`)
  const days = Math.max(1, Math.round((end - start) / 86400000) + 1)
  return {
    known: dated.length,
    perDay: Math.round((dated.length / days) * 100) / 100,
    perWeek: Math.round((dated.length / days) * 7 * 100) / 100,
    spanDays: days,
    first,
    last,
    asOf: now,
  }
}

export function buildTamModel(rfps, now = new Date(), assumptions = DEFAULT_ASSUMPTIONS) {
  const rows = (rfps || []).map((rfp) => {
    const scored = scoreRfp(rfp, now)
    return {
      ...rfp,
      past: isPastDue(rfp, now),
      daysLeft: calendarDaysUntil(rfp.dueDate, now),
      sector: rfpSector(rfp),
      workTypes: rfpWorkTypes(rfp),
      wordpress: classifyWordpress(rfp),
      budget: classifyMarketingBudget(rfp),
      confirmed: confirmedFit(rfp),
      ...scored,
    }
  })

  const open = rows.filter((rfp) => !rfp.past)
  const closed = rows.filter((rfp) => rfp.past)
  const confirmed = rows.filter((rfp) => rfp.confirmed.fit)
  const possible = rows.filter((rfp) => rfp.confirmed.possible)
  const pursued = rows.filter(isPursued)
  const submitted = rows.filter(isSubmitted)
  const won = rows.filter((rfp) => rfp.status === 'Won')
  const lost = rows.filter((rfp) => rfp.status === 'Lost')
  const passed = rows.filter((rfp) => rfp.status === 'Pass')
  const shortlistTracked = rows.filter((rfp) => /shortlist|interview/i.test(`${rfp.notes || ''} ${rfp.status || ''}`) && rfp.status !== 'New')

  const websites = rows.filter(isWebsiteRfp)
  const marketing = rows.filter((rfp) => rfpWorkTypes(rfp).includes('marketing'))
  const both = rows.filter((rfp) => rfpWorkTypes(rfp).includes('websites') && rfpWorkTypes(rfp).includes('marketing'))
  const wordpressRequired = websites.filter((rfp) => rfp.platform === 'wordpress')
  const cmsOpen = websites.filter((rfp) => rfp.platform === 'open')
  const platformUnknown = websites.filter((rfp) => !rfp.platform || rfp.platform === 'unknown')

  const due7 = open.filter((rfp) => rfp.daysLeft <= 7)
  const due14 = open.filter((rfp) => rfp.daysLeft <= 14)
  const missed = closed.filter((rfp) => !isSubmitted(rfp) && rfp.status !== 'Pass')
  const submittedOnTime = submitted.filter((rfp) => {
    if (!rfp.dateSubmitted || !rfp.dueDate) return false
    return rfp.dateSubmitted <= rfp.dueDate
  })

  const window = observationWindow(rows)
  const issuedArrivals = arrivalsFromIssued(rows, now)

  const go = pursued.length
  const fitCount = confirmed.length
  const found = rows.length
  const submittedCount = submitted.length
  const shortlistCount = shortlistTracked.length
  const wonCount = won.length

  const stages = [
    { id: 'found', label: 'Found', count: found, tracked: true, note: 'RFPs currently on the tracker' },
    { id: 'fit', label: 'Fit', count: fitCount, tracked: true, note: 'WordPress-required websites, or marketing with confirmed ~$100K/yr agency fees' },
    { id: 'go', label: 'Go decision', count: go, tracked: true, note: 'Status is Reviewing, In progress, Submitted, Won, or Lost' },
    { id: 'submitted', label: 'Submitted', count: submittedCount, tracked: true, note: 'Status Submitted or a submitted date in Supabase' },
    {
      id: 'shortlist',
      label: 'Shortlisted / Interview',
      count: shortlistCount,
      tracked: shortlistCount > 0,
      assumed: shortlistCount === 0,
      assumedCount: Math.round(submittedCount * (Number(assumptions.shortlistRatePct) || 0) / 100),
      note: shortlistCount > 0 ? 'Interview or shortlist mentioned on the record' : 'Not tracked — assumed from submitted × shortlist rate',
    },
    { id: 'won', label: 'Won', count: wonCount, tracked: true, note: 'Status Won on the tracker or in Supabase' },
  ]

  const realStages = stages.filter((stage) => stage.tracked && stage.id !== 'won')
  let biggestLeak = null
  for (let i = 1; i < realStages.length; i += 1) {
    const from = realStages[i - 1]
    const to = realStages[i]
    if (to.count > from.count) continue
    const drop = dropOff(from.count, to.count)
    if (!biggestLeak || drop > biggestLeak.drop) {
      biggestLeak = { from: from.label, to: to.label, drop, lost: from.count - to.count }
    }
  }
  if (wonCount === 0 && lost.length === 0 && submittedCount > 0) {
    // Outcomes are unrecorded, so Won is not treated as a measured 100% loss.
  }

  const withProgress = rows.filter((rfp) => rfp.signoff && signoffCount(rfp.signoff) > 0)
  const stepCounts = SIGN_OFF_STEPS.map((step) => ({
    ...step,
    done: rows.filter((rfp) => rfp.signoff?.[step.key]).length,
  }))

  const queue = [...open].sort((a, b) => String(a.dueAt || a.dueDate).localeCompare(String(b.dueAt || b.dueDate)))

  const mix = {
    total: rows.length,
    websites: websites.length,
    marketing: marketing.length,
    both: both.length,
    wordpressRequired: wordpressRequired.length,
    cmsOpen: cmsOpen.length,
    platformUnknown: platformUnknown.length,
    education: rows.filter((rfp) => rfp.sector === 'Education').length,
    nonEducation: rows.filter((rfp) => rfp.sector === 'Non-education').length,
  }

  const capacity = capacityOutputs(assumptions)

  const leverage = highestLeverageMoves({
    found,
    fitCount,
    possible: possible.length,
    go,
    submittedCount,
    wonCount,
    lostCount: lost.length,
    missed: missed.length,
    openNew: open.filter((rfp) => rfp.status === 'New').length,
    due7: due7.length,
    confirmedOpenUnpursued: open.filter((rfp) => rfp.confirmed.fit && !isPursued(rfp)).length,
    progressRows: withProgress.length,
  })

  return {
    rows,
    open,
    closed,
    queue,
    confirmed,
    possible,
    pursued,
    submitted,
    won,
    lost,
    passed,
    due7,
    due14,
    missed,
    submittedOnTime,
    mix,
    window,
    issuedArrivals,
    stages,
    biggestLeak,
    stepCounts,
    withProgress,
    capacity,
    leverage,
    counts: {
      found,
      open: open.length,
      closed: closed.length,
      confirmedFit: fitCount,
      possibleFit: possible.length,
      pursued: go,
      submitted: submittedCount,
      won: wonCount,
      lost: lost.length,
      pass: passed.length,
      due7: due7.length,
      due14: due14.length,
      missed: missed.length,
      progressTracked: withProgress.length,
    },
    pct,
  }
}

export function capacityOutputs(assumptions) {
  const bidsPerWeek = Number(assumptions.bidsPerWeek) || 0
  const hoursA = Number(assumptions.hoursA) || 0
  const teamHours = Number(assumptions.teamHoursPerWeek) || 0
  const winRate = (Number(assumptions.winRatePct) || 0) / 100
  const revenue = Number(assumptions.avgAnnualRevenue) || 0
  const hoursNeeded = bidsPerWeek * hoursA
  const capacityBids = hoursA > 0 ? teamHours / hoursA : 0
  const feasibleBidsPerWeek = Math.min(bidsPerWeek, capacityBids)
  const bidsPerMonth = Math.round(feasibleBidsPerWeek * 4.345 * 10) / 10
  const winsPerMonth = Math.round(bidsPerMonth * winRate * 100) / 100
  const annualRevenue = Math.round(winsPerMonth * 12 * revenue)
  return {
    hoursNeeded,
    capacityBidsPerWeek: Math.round(capacityBids * 100) / 100,
    feasibleBidsPerWeek: Math.round(feasibleBidsPerWeek * 100) / 100,
    bidsPerMonth,
    winsPerMonth,
    annualRevenue,
    overCapacity: hoursNeeded > teamHours,
  }
}

export function highestLeverageMoves(stats) {
  const moves = []
  if (stats.confirmedOpenUnpursued > 0) {
    moves.push({
      title: `Make a go / no-go on the ${stats.confirmedOpenUnpursued} open confirmed-fit RFPs that are still New`,
      body: 'These already match WordPress or the confirmed fee bar. A 5-minute score this week is cheaper than discovering them after the questions deadline.',
    })
  }
  if (stats.openNew > 0) {
    moves.push({
      title: `Clear the ${stats.openNew} open RFPs still sitting in New`,
      body: 'Most of the board has no Supabase progress row. Until status moves, the funnel cannot show a real go rate.',
    })
  }
  if (stats.missed > 0) {
    moves.push({
      title: stats.missed === 1
        ? 'Close the loop on 1 past-due RFP that was never submitted'
        : `Close the loop on ${stats.missed} past-due RFPs that were never submitted`,
      body: 'Mark Pass or Lost so missed deadlines stop looking like live pipeline.',
    })
  }
  if (stats.wonCount === 0 && stats.lostCount === 0) {
    moves.push({
      title: 'Record Won or Lost on every submitted RFP, and request the scoring sheet on a loss',
      body: 'Win rate is not tracked. Three submissions are in, and none has an outcome yet.',
    })
  }
  if (stats.due7 > 0) {
    moves.push({
      title: `Staff the ${stats.due7} open RFPs due in the next 7 days`,
      body: 'Deadline load is the conversion constraint this week. A and B tiers go first; C tiers get a documented no-bid.',
    })
  }
  if (stats.progressRows < 10) {
    moves.push({
      title: 'Run the 6-step sign-off on every pursued RFP',
      body: `Only ${stats.progressRows} RFPs have any sign-off checked in Supabase. Capacity leaks when download, setup, insurance, and signature are invisible.`,
    })
  }
  return moves.slice(0, 3)
}

export function formatMoney(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0)
}

export function loadAssumptions(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem('brandastic-tam-assumptions')
    if (!raw) return { ...DEFAULT_ASSUMPTIONS }
    return { ...DEFAULT_ASSUMPTIONS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_ASSUMPTIONS }
  }
}

export function saveAssumptions(next, storage = globalThis.localStorage) {
  try {
    storage?.setItem('brandastic-tam-assumptions', JSON.stringify(next))
  } catch {
    // Ignore quota or private-mode failures; the calculator still works in memory.
  }
}
