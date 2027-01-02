import { educationRfps } from '../data/educationRfps.js'
import { nonEducationMarketingRfps } from '../data/nonEducationMarketingRfps.js'
import {
  calendarDaysUntil,
  isPastDue,
  isWebsiteRfp,
  rfpSector,
  rfpWorkTypes,
} from './rfps.js'
import { SIGN_OFF_STEPS, mergeRfpProgress } from './rfpProgress.js'

export const TRACKED_RFPS = [...educationRfps, ...nonEducationMarketingRfps]

export const FIT_RULES = {
  website: 'Website RFPs fit when WordPress is required or the CMS is open.',
  marketing: 'Marketing and SEO RFPs fit when the record supports about $100K/yr in agency fees.',
}

export const DEFAULT_ASSUMPTIONS = {
  winRatePct: 15,
  shortlistRatePct: 30,
  bidsPerWeek: 2,
  hoursA: 28,
  hoursB: 12,
  hoursC: 1,
  teamHoursWeek: 20,
  rfpHoursSharePct: 25,
  annualContractValue: 175000,
  foundPerWeek: 8,
  erinWeeklyHours: 8,
}

export const ASSUMPTION_LABELS = {
  winRatePct: 'Assumed win rate',
  shortlistRatePct: 'Assumed shortlist / interview rate',
  bidsPerWeek: 'Assumed bids we choose to pursue per week',
  hoursA: 'Assumed hours per A-tier bid',
  hoursB: 'Assumed hours per B-tier bid',
  hoursC: 'Assumed hours per C-tier screen',
  teamHoursWeek: 'Assumed RFP hours available per week',
  rfpHoursSharePct: 'Assumed share of named-owner weekly capacity spent on RFPs',
  annualContractValue: 'Assumed new annual revenue per win',
  foundPerWeek: 'Assumed RFPs found per week',
  erinWeeklyHours: 'Assumed Erin weekly hours (Erin is not on labor_rates)',
}

const GO_STATUSES = new Set(['Reviewing', 'In progress', 'Submitted', 'Won', 'Lost'])
const SUBMITTED_STATUSES = new Set(['Submitted', 'Won', 'Lost'])

function textBlob(rfp) {
  return `${rfp?.value?.summary || ''} ${rfp?.value?.detail || ''} ${rfp?.notes || ''} ${rfp?.scope || ''}`.toLowerCase()
}

export function marketingBudgetClass(rfp) {
  if (!rfpWorkTypes(rfp).includes('marketing')) return 'n/a'
  const text = textBlob(rfp)
  const summary = String(rfp?.value?.summary || '').toLowerCase()
  const source = String(rfp?.value?.source || '')

  if (/agency fee portion likely under \$100k|likely under \$100k/.test(text)) return 'below'
  if (/\$40k–\$61k yr 1|\$40k-\$61k yr 1/.test(summary)) return 'below'
  if (/could reach \$100k/.test(text) && !/\$100k\+/.test(text) && !/above \$100k/.test(text)) return 'uncertain'
  if (/around \$100k\/yr/.test(text) && !/\$100k\+/.test(text) && !/above \$100k/.test(text)) return 'uncertain'

  const feeTalk = /agency fees|\/yr fees|fees \/ 3 yrs|plus media/.test(text)
  if (feeTalk && (/\$100k\+/.test(text) || /\$1[5-9][0-9],000/.test(text) || /\$167k/.test(text) || /\$530\.4k fees/.test(text) || /\$150,000–\$200,000\/yr plus media/.test(text))) {
    if (source === 'Unconfirmed est.' || /est\./.test(summary) || /est\. \$100k/.test(text)) return 'estimated'
    return 'stated'
  }
  if (/\$100k\+\/yr agency fees|well above \$100k\/yr agency fees|around or above \$100k\/yr|around \$100k\+\/yr/.test(text)) {
    return 'estimated'
  }
  if (/media spend|net media|incl\. media|including media|planning budget, likely incl|indicative media/.test(text)) {
    return 'media-unknown-fees'
  }
  if (/all-in/.test(text)) return 'all-in-unknown-fees'
  return 'unknown'
}

export function wordpressClass(rfp) {
  if (!isWebsiteRfp(rfp)) return 'n/a'
  if (rfp.platform === 'wordpress') return 'wordpress'
  if (rfp.platform === 'open') return 'open'
  if (rfp.platform === 'other') return 'other'
  return 'unknown'
}

export function classifyFit(rfp) {
  const types = rfpWorkTypes(rfp)
  const website = types.includes('websites')
  const marketing = types.includes('marketing')
  const wordpress = wordpressClass(rfp)
  const budget = marketingBudgetClass(rfp)
  const reasons = []

  if (website && wordpress === 'other') reasons.push('Website requires a non-WordPress platform')
  if (website && wordpress === 'unknown') reasons.push('Website platform is not stated, so WordPress is unconfirmed')
  if (marketing && budget === 'below') reasons.push('Recorded budget is below the ~$100K/yr agency-fee bar')
  if (marketing && budget === 'uncertain') reasons.push('Budget may or may not reach ~$100K/yr in agency fees')
  if (marketing && (budget === 'unknown' || budget === 'media-unknown-fees' || budget === 'all-in-unknown-fees')) {
    reasons.push('Agency-fee budget is not confirmed at ~$100K/yr')
  }

  const websiteFail = website && wordpress === 'other'
  const marketingFail = marketing && budget === 'below'
  const websiteUnknown = website && wordpress === 'unknown'
  const marketingUnknown = marketing && budget !== 'stated' && budget !== 'estimated' && budget !== 'below'
  const websiteOk = !website || wordpress === 'wordpress' || wordpress === 'open'
  const marketingOk = !marketing || budget === 'stated' || budget === 'estimated'

  let fit = 'unknown'
  if (websiteFail || marketingFail) fit = 'no'
  else if (websiteOk && marketingOk && !websiteUnknown && !marketingUnknown) fit = 'yes'

  return {
    fit,
    wordpress,
    budget,
    reasons,
    website,
    marketing,
  }
}

function deadlineScore(rfp, now) {
  if (isPastDue(rfp, now)) return 0
  const days = calendarDaysUntil(rfp.dueDate, now)
  if (days >= 21) return 15
  if (days >= 14) return 12
  if (days >= 7) return 8
  if (days >= 3) return 4
  return 2
}

export function scoreRfp(rfp, now = new Date()) {
  const fit = classifyFit(rfp)
  const trackerFit = Number(rfp.fit) || 0
  const scope = Math.round((trackerFit / 5) * 25)
  let budget = 8
  if (!fit.marketing) budget = 15
  else if (fit.budget === 'stated') budget = 20
  else if (fit.budget === 'estimated') budget = 14
  else if (fit.budget === 'below') budget = 0
  else if (fit.budget === 'uncertain') budget = 6

  let wordpress = 15
  if (fit.website) {
    if (fit.wordpress === 'wordpress') wordpress = 20
    else if (fit.wordpress === 'open') wordpress = 16
    else if (fit.wordpress === 'unknown') wordpress = 8
    else wordpress = 0
  }

  const blob = textBlob(rfp)
  const incumbency = /incumbent/.test(blob) ? 6 : 10
  const deadline = deadlineScore(rfp, now)
  const score = Math.max(0, Math.min(100, scope + budget + wordpress + incumbency + deadline))

  let band = 'C'
  if (fit.fit === 'no' || isPastDue(rfp, now)) band = 'C'
  else if (fit.fit === 'yes' && score >= 75) band = 'A'
  else if (score >= 55) band = 'B'

  return {
    score,
    band,
    parts: {
      scope,
      budget,
      wordpress,
      incumbency,
      deadline,
      trackerFit,
    },
    fit,
  }
}

export function recommendOwner(rfp, scored) {
  if (scored.band === 'C') return 'Pass / partner'
  if (rfp.status === 'Submitted' || rfp.status === 'Won' || rfp.status === 'Lost') return 'Justin'
  if (scored.band === 'A') return 'Melissa'
  return 'Melissa'
}

export function recommendTier(scored) {
  return scored.band
}

function pct(part, whole) {
  if (!whole) return 0
  return Math.round((part / whole) * 1000) / 10
}

function dropOff(from, to) {
  if (!from) return 0
  return Math.round(((from - to) / from) * 1000) / 10
}

export function mergeTrackedRfps(progressRows = []) {
  return mergeRfpProgress(TRACKED_RFPS, progressRows)
}

export function buildConversionModel(rfps, now = new Date(), assumptions = DEFAULT_ASSUMPTIONS) {
  const decorated = rfps.map((rfp) => {
    const scored = scoreRfp(rfp, now)
    const past = isPastDue(rfp, now)
    return {
      ...rfp,
      past,
      daysLeft: calendarDaysUntil(rfp.dueDate, now),
      sector: rfpSector(rfp),
      workTypes: rfpWorkTypes(rfp),
      scored,
      owner: recommendOwner(rfp, scored),
      tier: scored.band,
    }
  })

  const found = decorated.length
  const open = decorated.filter((rfp) => !rfp.past)
  const closed = decorated.filter((rfp) => rfp.past)
  const fitYes = decorated.filter((rfp) => rfp.scored.fit.fit === 'yes')
  const fitUnknown = decorated.filter((rfp) => rfp.scored.fit.fit === 'unknown')
  const fitNo = decorated.filter((rfp) => rfp.scored.fit.fit === 'no')
  const go = decorated.filter((rfp) => GO_STATUSES.has(rfp.status))
  const submitted = decorated.filter((rfp) => SUBMITTED_STATUSES.has(rfp.status) || rfp.dateSubmitted)
  const won = decorated.filter((rfp) => rfp.status === 'Won')
  const lost = decorated.filter((rfp) => rfp.status === 'Lost')
  const passed = decorated.filter((rfp) => rfp.status === 'Pass')
  const shortlistedTracked = decorated.filter((rfp) => (rfp.milestones || []).some((item) => /interview|shortlist/i.test(`${item.kind} ${item.label}`)))
  const missed = closed.filter((rfp) => !SUBMITTED_STATUSES.has(rfp.status) && rfp.status !== 'Pass')
  const dueSoon = open.filter((rfp) => rfp.daysLeft <= 7)
  const inProgress = decorated.filter((rfp) => rfp.status === 'In progress' || rfp.status === 'Reviewing')

  const websites = decorated.filter((rfp) => rfp.workTypes.includes('websites') && !rfp.workTypes.includes('marketing'))
  const marketing = decorated.filter((rfp) => rfp.workTypes.includes('marketing') && !rfp.workTypes.includes('websites'))
  const both = decorated.filter((rfp) => rfp.workTypes.includes('websites') && rfp.workTypes.includes('marketing'))

  const wordpressRequired = decorated.filter((rfp) => rfp.scored.fit.wordpress === 'wordpress')
  const wordpressOpen = decorated.filter((rfp) => rfp.scored.fit.wordpress === 'open')
  const wordpressUnknown = decorated.filter((rfp) => rfp.scored.fit.wordpress === 'unknown')

  const dueDates = decorated.map((rfp) => rfp.dueDate).filter(Boolean).sort()
  const firstDue = dueDates[0] || null
  const lastDue = dueDates[dueDates.length - 1] || null
  const spanDays = firstDue && lastDue ? Math.max(1, calendarDaysUntil(lastDue, new Date(`${firstDue}T00:00:00`)) + 1) : 1
  const deadlinesPerWeek = Math.round((found / spanDays) * 7 * 10) / 10
  const deadlinesPerDay = Math.round((found / spanDays) * 10) / 10

  const shortlistCount = shortlistedTracked.length
  const shortlistAssumed = shortlistCount === 0
  const shortlisted = shortlistAssumed
    ? Math.round(submitted.length * (Number(assumptions.shortlistRatePct) / 100) * 10) / 10
    : shortlistCount

  const stages = [
    { id: 'found', label: 'Found', count: found, note: 'RFPs currently on the Brandastic tracker' },
    { id: 'fit', label: 'Fit', count: fitYes.length, note: 'Meet WordPress and ~$100K/yr agency-fee rules' },
    { id: 'go', label: 'Go decision', count: go.length, note: 'Status is Reviewing, In progress, Submitted, Won, or Lost' },
    { id: 'submitted', label: 'Submitted', count: submitted.length, note: 'Status Submitted, Won, or Lost, or a submitted date is saved' },
    {
      id: 'shortlisted',
      label: 'Shortlisted / Interview',
      count: shortlisted,
      assumed: shortlistAssumed,
      note: shortlistAssumed
        ? 'Interview outcomes are not tracked. Count uses the editable shortlist-rate assumption.'
        : 'RFPs with an interview or shortlist milestone',
    },
    { id: 'won', label: 'Won', count: won.length, note: 'Status Won on the tracker' },
  ].map((stage, index, list) => ({
    ...stage,
    dropFromPrior: index === 0 ? 0 : dropOff(list[index - 1].count, stage.count),
  }))

  const outcomesUnknown = submitted.length > 0 && won.length + lost.length === 0
  const trackedStages = stages.filter((stage) => !stage.assumed && !(outcomesUnknown && stage.id === 'won'))
  let biggestLeak = trackedStages[1] || stages[1]
  for (const stage of trackedStages.slice(1)) {
    if (stage.dropFromPrior > biggestLeak.dropFromPrior) biggestLeak = stage
  }

  const statusCounts = decorated.reduce((acc, rfp) => {
    acc[rfp.status] = (acc[rfp.status] || 0) + 1
    return acc
  }, {})

  const stepCounts = SIGN_OFF_STEPS.map((step) => ({
    ...step,
    done: decorated.filter((rfp) => rfp.signoff?.[step.key] || rfp[step.key]).length,
  }))

  const submittedLate = submitted.filter((rfp) => {
    if (!rfp.dateSubmitted) return false
    return rfp.dateSubmitted > rfp.dueDate
  })

  const openQueue = [...open].sort((a, b) => String(a.dueAt || a.dueDate).localeCompare(String(b.dueAt || b.dueDate)))

  return {
    now,
    decorated,
    found,
    open: open.length,
    closed: closed.length,
    fitYes: fitYes.length,
    fitUnknown: fitUnknown.length,
    fitNo: fitNo.length,
    fitShare: pct(fitYes.length, found),
    go: go.length,
    submitted: submitted.length,
    won: won.length,
    lost: lost.length,
    passed: passed.length,
    missed: missed.length,
    missedNames: missed.map((rfp) => rfp.shortName),
    dueSoon: dueSoon.length,
    inProgress: inProgress.length,
    websites: websites.length,
    marketing: marketing.length,
    both: both.length,
    wordpressRequired: wordpressRequired.length,
    wordpressOpen: wordpressOpen.length,
    wordpressUnknown: wordpressUnknown.length,
    education: decorated.filter((rfp) => rfp.sector === 'Education').length,
    nonEducation: decorated.filter((rfp) => rfp.sector === 'Non-education').length,
    firstDue,
    lastDue,
    spanDays,
    deadlinesPerWeek,
    deadlinesPerDay,
    stages,
    biggestLeak,
    statusCounts,
    stepCounts,
    submittedLate: submittedLate.length,
    openQueue,
    pursuedNames: go.map((rfp) => rfp.shortName),
    submittedNames: submitted.map((rfp) => rfp.shortName),
    feeAnchors: feeAnchorValues(decorated),
  }
}

export function feeAnchorValues(rfps) {
  const anchors = []
  for (const rfp of rfps) {
    const text = `${rfp.value?.summary || ''} ${rfp.value?.detail || ''}`
    if (rfp.id === 'tamusa-rfp-27-4013') anchors.push({ id: rfp.id, name: rfp.shortName, annual: 183200, label: '$183.2K/yr agency fees on the Brandastic bid' })
    if (rfp.id === 'slo-iwma-advertising-outreach') anchors.push({ id: rfp.id, name: rfp.shortName, annual: 175000, label: 'Midpoint of stated $150,000–$200,000/yr plus media' })
    if (rfp.id === 'mtc-lpa-rfq-29368') anchors.push({ id: rfp.id, name: rfp.shortName, annual: 167000, label: '~$167K/yr estimated agency fees' })
    void text
  }
  const annuals = anchors.map((item) => item.annual).sort((a, b) => a - b)
  const median = annuals.length ? annuals[Math.floor(annuals.length / 2)] : null
  return { anchors, median }
}

export function capacityOutputs(assumptions) {
  const bidsPerWeek = Number(assumptions.bidsPerWeek) || 0
  const hoursA = Number(assumptions.hoursA) || 0
  const hoursB = Number(assumptions.hoursB) || 0
  const teamHoursWeek = Number(assumptions.teamHoursWeek) || 0
  const winRate = (Number(assumptions.winRatePct) || 0) / 100
  const annual = Number(assumptions.annualContractValue) || 0
  const mixA = 0.3
  const hoursPerBid = hoursA * mixA + hoursB * (1 - mixA)
  const capacityBidsWeek = hoursPerBid > 0 ? teamHoursWeek / hoursPerBid : 0
  const chosenBidsWeek = Math.min(bidsPerWeek, capacityBidsWeek || bidsPerWeek)
  const bidsMonth = chosenBidsWeek * 4.345
  const winsMonth = bidsMonth * winRate
  const revenue = winsMonth * annual
  return {
    hoursPerBid: Math.round(hoursPerBid * 10) / 10,
    capacityBidsWeek: Math.round(capacityBidsWeek * 10) / 10,
    bidsMonth: Math.round(bidsMonth * 10) / 10,
    winsMonth: Math.round(winsMonth * 100) / 100,
    revenueMonth: Math.round(revenue),
    revenueYear: Math.round(winsMonth * 12 * annual),
    constrained: bidsPerWeek > capacityBidsWeek && capacityBidsWeek > 0,
  }
}

export function namedOwnerCapacity(laborRows = [], assumptions = DEFAULT_ASSUMPTIONS) {
  const wanted = [
    { key: 'aimee', match: /aimee/i, label: 'Aimee McAfee' },
    { key: 'melissa', match: /^melissa$/i, label: 'Melissa' },
    { key: 'justin', match: /justin nassie/i, label: 'Justin Nassie' },
  ]
  const people = wanted.map((person) => {
    const row = laborRows.find((item) => person.match.test(String(item.name || '')))
    return {
      ...person,
      weeklyCapacity: row ? Number(row.weekly_capacity ?? row.weeklyCapacity) : null,
      source: row ? 'labor_rates.weekly_capacity' : 'not on labor_rates',
    }
  })
  people.push({
    key: 'erin',
    label: 'Erin',
    weeklyCapacity: Number(assumptions.erinWeeklyHours) || 0,
    source: 'assumption',
  })
  const known = people.filter((person) => person.weeklyCapacity != null)
  const total = known.reduce((sum, person) => sum + Number(person.weeklyCapacity || 0), 0)
  const share = (Number(assumptions.rfpHoursSharePct) || 0) / 100
  return {
    people,
    totalWeeklyCapacity: total,
    assumedRfpHours: Math.round(total * share * 10) / 10,
  }
}

export function highestLeverageMoves(model) {
  const moves = []
  const goRate = model.fitYes ? model.go / model.fitYes : 0
  if (model.fitYes - model.go >= 5) {
    moves.push({
      title: 'Make a same-day go / no-go on every fit RFP',
      detail: `${model.fitYes} tracked RFPs meet the fit rules, and ${model.go} have a go decision. ${model.fitYes - model.go} fit RFPs are still sitting in New.`,
    })
  }
  if (model.dueSoon > 0) {
    moves.push({
      title: 'Clear the next 7 days of deadlines first',
      detail: `${model.dueSoon} open RFPs are due within 7 days. Capacity is the constraint, so those dates decide what can still be submitted.`,
    })
  }
  if (model.fitUnknown > 0) {
    moves.push({
      title: 'Confirm WordPress and agency-fee budget before writing',
      detail: `${model.fitUnknown} RFPs cannot be scored as a fit yet because the platform or the ~$100K/yr fee budget is unconfirmed.`,
    })
  }
  if (model.missed > 0) {
    moves.push({
      title: 'Stop silent misses on due dates',
      detail: `${model.missed} past-due RFP${model.missed === 1 ? '' : 's'} never reached Submitted: ${model.missedNames.join(', ')}.`,
    })
  }
  if (model.submitted > 0 && model.won === 0) {
    moves.push({
      title: 'Track shortlist, interview, win, and loss on every submitted bid',
      detail: `${model.submitted} RFPs are submitted and 0 are marked Won. Without those outcomes, win rate stays an assumption.`,
    })
  }
  if (goRate < 0.5 && moves.length < 3) {
    moves.push({
      title: 'Reuse the library so B-tier bids take fewer hours',
      detail: 'Most tracked RFPs are still New. A reusable library is what lets the team submit more of the fit pile.',
    })
  }
  return moves.slice(0, 3)
}

export function loadAssumptions() {
  try {
    const raw = localStorage.getItem('brandastic-tam-assumptions')
    if (!raw) return { ...DEFAULT_ASSUMPTIONS }
    return { ...DEFAULT_ASSUMPTIONS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_ASSUMPTIONS }
  }
}

export function saveAssumptions(next) {
  try {
    localStorage.setItem('brandastic-tam-assumptions', JSON.stringify(next))
  } catch {
    // Ignore storage failures; the calculator still works in memory.
  }
}
