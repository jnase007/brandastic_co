export const SALVIN_YS_PRESET = {
  startMonth: '2027-04',
  lastMonth: '2027-03',
  keepRatio: 0.3,
  cutPct: 70,
}

export const DEFAULT_STARTING_CASH = '143,908'
export const DEFAULT_CASH_SAFETY = '50,000'
export const STARTING_CASH_NOTE = 'Editable starting cash. Defaults to QuickBooks Online Positive Bank Cash of $143,908 from the Dec 28, 2026 snapshot until you type a different balance.'

export function parseMoney(value) {
  return Number(String(value || '').replace(/[$,]/g, '')) || 0
}

export function withCommas(value) {
  const text = String(value ?? '')
  const negative = text.trim().startsWith('-')
  const raw = text.replace(/[^0-9.]/g, '')
  if (!raw) return ''
  const parts = raw.split('.')
  const whole = parts[0]
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const body = parts.length > 1 ? grouped + '.' + parts.slice(1).join('').slice(0, 2) : grouped
  return negative ? '-' + body : body
}

export function money(value) {
  if (value == null || Number.isNaN(value)) return '—'
  return Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export function monthKeyFromDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function parseMonthKey(key) {
  const match = String(key || '').match(/^(\d{4})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  if (month < 1 || month > 12) return null
  return { year, month }
}

export function addMonths(key, delta) {
  const parsed = parseMonthKey(key)
  if (!parsed) return ''
  const date = new Date(parsed.year, parsed.month - 1 + delta, 1)
  return monthKeyFromDate(date)
}

export function previousMonth(key) {
  return addMonths(key, -1)
}

export function nextMonth(key) {
  return addMonths(key, 1)
}

export function monthLabel(key) {
  const parsed = parseMonthKey(key)
  if (!parsed) return ''
  return new Date(parsed.year, parsed.month - 1, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' })
}

export function scenarioHorizon(now = new Date(), count = 12) {
  const months = []
  for (let i = 0; i < count; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const key = monthKeyFromDate(date)
    months.push({ key, label: monthLabel(key) })
  }
  return months
}

export function monthOptions(horizon, extraKeys = []) {
  const keys = new Set((horizon || []).map((row) => row.key).filter(Boolean))
  if (horizon?.[0]?.key) keys.add(previousMonth(horizon[0].key))
  for (const key of extraKeys) {
    if (parseMonthKey(key)) keys.add(key)
  }
  keys.add(SALVIN_YS_PRESET.startMonth)
  keys.add(SALVIN_YS_PRESET.lastMonth)
  return [...keys].filter(Boolean).sort().map((key) => ({ key, label: monthLabel(key) }))
}

export function amountInMonth(current, key, plan) {
  const nextFrom = plan?.nextFrom || ''
  const nextAmount = parseMoney(plan?.nextAmount)
  const end = plan?.end || ''
  if (nextFrom && key >= nextFrom) return nextAmount
  if (end && key > end) return 0
  return Number(current) || 0
}

export function resolvedPlan(clientId, clientPlans, clientEnds) {
  const plan = clientPlans?.[clientId] || {}
  return {
    end: plan.end || clientEnds?.[clientId] || '',
    nextFrom: plan.nextFrom || '',
    nextAmount: plan.nextAmount == null ? '' : String(plan.nextAmount),
  }
}

export function planIsActive(plan) {
  return Boolean(plan?.end || plan?.nextFrom)
}

export function changeStartMonth(plan) {
  if (plan?.nextFrom) return plan.nextFrom
  if (plan?.end) return nextMonth(plan.end)
  return ''
}

export function lastMonthAtCurrent(plan) {
  if (plan?.end) return plan.end
  if (plan?.nextFrom) return previousMonth(plan.nextFrom)
  return ''
}

export function retainedAmount(current, keepRatio) {
  return Math.round((Number(current) || 0) * keepRatio)
}

export function cutAmount(current, cutPct) {
  return retainedAmount(current, 1 - Number(cutPct) / 100)
}

export function makePlan({ startMonth, nextAmount, lastMonth }) {
  const start = startMonth || ''
  const end = lastMonth || (start ? previousMonth(start) : '')
  return {
    end,
    nextFrom: start,
    nextAmount: nextAmount == null || nextAmount === '' ? '' : String(nextAmount),
  }
}

export function defaultStartMonth(horizon, now = new Date()) {
  const current = monthKeyFromDate(now)
  const upcoming = nextMonth(current)
  if ((horizon || []).some((row) => row.key === upcoming)) return upcoming
  if ((horizon || []).some((row) => row.key === current)) return current
  return horizon?.[0]?.key || upcoming
}

export function summarizePlan(current, plan) {
  if (!planIsActive(plan)) return ''
  const start = changeStartMonth(plan)
  const last = lastMonthAtCurrent(plan)
  const from = Number(current) || 0
  const next = plan.nextFrom ? parseMoney(plan.nextAmount) : 0
  const startLabel = monthLabel(start) || start
  const gap = last && start && last !== previousMonth(start)
  const gapBit = gap ? `, last full month ${monthLabel(last)}` : ''
  if (next === 0) return `Leaves starting ${startLabel}${gapBit} (${money(from)} → $0/mo)`
  const pctChange = from > 0 ? Math.round(((next - from) / from) * 100) : null
  const pctLabel = pctChange == null || pctChange === 0
    ? ''
    : `${pctChange > 0 ? '+' : '−'}${Math.abs(pctChange)}% `
  return `${pctLabel}starting ${startLabel}${gapBit} (${money(from)} → ${money(next)}/mo)`
}

export function isSalvinClient(name) {
  return /\bsalvin\b/i.test(String(name || ''))
}

export function isYsClient(name) {
  const value = String(name || '').trim().toLowerCase()
  return value.includes('young surgical') || value === 'ys' || value.startsWith('ys ')
}

export function isSalvinOrYs(name) {
  return isSalvinClient(name) || isYsClient(name)
}

export function applySalvinYsPreset(clients) {
  const plans = {}
  const ends = {}
  for (const client of clients || []) {
    if (!isSalvinOrYs(client.name)) continue
    const nextAmount = retainedAmount(client.monthly, SALVIN_YS_PRESET.keepRatio)
    plans[client.id] = {
      end: SALVIN_YS_PRESET.lastMonth,
      nextFrom: SALVIN_YS_PRESET.startMonth,
      nextAmount: String(nextAmount),
    }
    ends[client.id] = SALVIN_YS_PRESET.lastMonth
  }
  return { plans, ends }
}

export function salvinYsPresetIsOn(clients, clientPlans, clientEnds) {
  const targets = (clients || []).filter((client) => isSalvinOrYs(client.name))
  if (!targets.length) return false
  return targets.every((client) => {
    const plan = resolvedPlan(client.id, clientPlans, clientEnds)
    const expected = retainedAmount(client.monthly, SALVIN_YS_PRESET.keepRatio)
    return (
      plan.nextFrom === SALVIN_YS_PRESET.startMonth &&
      plan.end === SALVIN_YS_PRESET.lastMonth &&
      parseMoney(plan.nextAmount) === expected
    )
  })
}

export function presetImpact(clients) {
  const rows = (clients || [])
    .filter((client) => isSalvinOrYs(client.name))
    .map((client) => {
      const current = Number(client.monthly) || 0
      const next = retainedAmount(current, SALVIN_YS_PRESET.keepRatio)
      return {
        id: client.id,
        name: client.name,
        current,
        next,
        drop: current - next,
      }
    })
  const current = rows.reduce((sum, row) => sum + row.current, 0)
  const next = rows.reduce((sum, row) => sum + row.next, 0)
  return {
    rows,
    current,
    next,
    monthlyDrop: current - next,
    annualDrop: (current - next) * 12,
    currentAnnual: current * 12,
    nextAnnual: next * 12,
  }
}

export function clearClientPlan(clientId, clientPlans, clientEnds) {
  const nextPlans = { ...(clientPlans || {}) }
  const nextEnds = { ...(clientEnds || {}) }
  delete nextPlans[clientId]
  delete nextEnds[clientId]
  return { clientPlans: nextPlans, clientEnds: nextEnds }
}

export function writeClientPlan(clientId, plan, clientPlans, clientEnds) {
  return {
    clientPlans: { ...(clientPlans || {}), [clientId]: plan },
    clientEnds: { ...(clientEnds || {}), [clientId]: plan?.end || '' },
  }
}

export function parseRosterHours(value) {
  const match = String(value || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
  if (!match) return 0
  const amount = Number(match[1])
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

export function parseRosterRate(value) {
  const amount = Number.parseFloat(String(value || '').replace(/[$,]/g, ''))
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

export function rosterMonthlyAmount(hours, rate) {
  const monthlyHours = Number(hours) || 0
  const billableRate = Number(rate) || 0
  if (monthlyHours <= 0 || billableRate <= 0) return 0
  return Math.round(monthlyHours * billableRate)
}

export function compactClientName(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function isNamedDefaultCashExclusion(name) {
  const raw = String(name || '').trim().toLowerCase()
  const compact = compactClientName(name)
  if (!compact) return false
  if (compact === 'brandastic' || compact.startsWith('brandastic')) return true
  if (compact.includes('focusformula') || compact.includes('focusformlua') || raw.includes('focus formula')) return true
  if (compact.includes('projecthunter') || raw.includes('project hunter')) return true
  if (compact.includes('complycapital') || /\bcomply\b/.test(raw)) return true
  return false
}

export function isInternalOrNonBillableClient(client) {
  if (client?.internal) return true
  const hasRate = client?.rate != null && client.rate !== ''
  const hasRateLabel = client?.rateLabel != null
  if (!hasRate && !hasRateLabel) return false
  const rate = hasRate ? Number(client.rate) : parseRosterRate(client.rateLabel)
  return !Number.isFinite(rate) || rate <= 0
}

export function defaultCashExcluded(client) {
  return isNamedDefaultCashExclusion(client?.name) || isInternalOrNonBillableClient(client)
}

export function emptyCashExclusions() {
  return { byId: {} }
}

export function normalizeCashExclusions(value) {
  const byId = {}
  const source = value?.byId && typeof value.byId === 'object' ? value.byId : value
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    for (const [id, excluded] of Object.entries(source)) {
      if (!id) continue
      if (excluded === true || excluded === false) byId[id] = excluded
    }
  }
  if (Array.isArray(value?.excludedIds)) {
    for (const id of value.excludedIds) {
      if (id) byId[id] = true
    }
  }
  if (Array.isArray(value?.includedIds)) {
    for (const id of value.includedIds) {
      if (id) byId[id] = false
    }
  }
  return { byId }
}

export function clientIsExcludedFromCash(client, exclusions) {
  const override = exclusions?.byId?.[client?.id]
  if (override === true || override === false) return override
  return defaultCashExcluded(client)
}

export function setCashExclusion(exclusions, clientId, excluded) {
  if (!clientId) return normalizeCashExclusions(exclusions)
  return {
    byId: {
      ...(normalizeCashExclusions(exclusions).byId),
      [clientId]: Boolean(excluded),
    },
  }
}

export function scenarioClientFromRosterRow(row) {
  const name = String(row?.client || row?.name || '').trim()
  const hours = parseRosterHours(row?.allocated) || parseRosterHours(row?.hours)
  const rate = parseRosterRate(row?.rate)
  return {
    id: row?.id,
    name,
    hours,
    rate,
    rateLabel: String(row?.rate || '').trim(),
    monthly: rosterMonthlyAmount(hours, rate),
    internal: isNamedDefaultCashExclusion(name) && compactClientName(name).startsWith('brandastic'),
  }
}

export function scenarioClientsFromRoster(rows) {
  return (rows || [])
    .map(scenarioClientFromRosterRow)
    .filter((client) => client.id && client.name)
}

export function splitCashForecastClients(clients, exclusions) {
  const included = []
  const excluded = []
  for (const client of clients || []) {
    if (clientIsExcludedFromCash(client, exclusions)) excluded.push(client)
    else included.push(client)
  }
  return { included, excluded }
}

export function excludedCashSummary(clients, exclusions) {
  const { excluded } = splitCashForecastClients(clients, exclusions)
  const monthly = excluded.reduce((sum, client) => sum + (Number(client.monthly) || 0), 0)
  return {
    count: excluded.length,
    monthly,
    annual: monthly * 12,
    rows: excluded,
  }
}

export function compactMoney(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  const sign = amount > 0 ? '+' : amount < 0 ? '-' : ''
  const abs = Math.abs(amount)
  if (abs >= 1000) {
    const thousands = abs / 1000
    const text = thousands >= 100 ? thousands.toFixed(0) : thousands.toFixed(1)
    return `${sign}$${text}K`
  }
  const rounded = Math.round(abs)
  return `${sign}$${rounded.toLocaleString('en-US')}`
}

export function shortMonthLabel(value) {
  const parsed = parseMonthKey(value)
  if (parsed) {
    return new Date(parsed.year, parsed.month - 1, 1).toLocaleString('en-US', { month: 'short', year: '2-digit' })
  }
  const text = String(value || '').trim()
  const named = text.match(/^([A-Za-z]{3})\s+(\d{4})$/)
  if (named) return `${named[1]} ${named[2].slice(-2)}`
  return text
}

export function cashRunwayStatus(forecast) {
  const start = Number(forecast?.startingCash) || 0
  const rows = forecast?.rows || []
  const safety = Number(forecast?.safetyThreshold) || 0
  if (start <= 0) {
    return {
      kind: 'depleted',
      months: 0,
      label: '0 months',
      detail: 'Starting cash is already at or below $0',
    }
  }

  let previous = start
  for (let i = 0; i < rows.length; i++) {
    const ending = Number(rows[i].endingCash) || 0
    if (ending <= 0) {
      const drop = previous - ending
      const fraction = drop > 0 ? Math.min(1, Math.max(0, previous / drop)) : 0
      const months = i + fraction
      return {
        kind: 'burning',
        months,
        label: `${months.toFixed(1)} months`,
        detail: `Cash hits $0 during ${shortMonthLabel(rows[i].key) || rows[i].label}`,
      }
    }
    previous = ending
  }

  const flows = rows.map((row) => Number(row.netCashFlow) || 0)
  const avg = flows.length ? flows.reduce((sum, value) => sum + value, 0) / flows.length : 0
  if (avg < 0) {
    const last = rows.length ? Number(rows[rows.length - 1].endingCash) || 0 : start
    const extra = last > 0 ? last / Math.abs(avg) : 0
    const months = rows.length + extra
    return {
      kind: 'burning',
      months,
      label: `${months.toFixed(1)} months`,
      detail: 'Still above $0 in this 12-month window; remaining months use the average burn',
    }
  }

  const lowest = forecast?.lowest ? Number(forecast.lowest.endingCash) : start
  if (lowest >= safety) {
    return {
      kind: 'safe',
      months: null,
      label: 'Above safety',
      detail: `Lowest ending cash stays at or above ${money(safety)}`,
    }
  }
  return {
    kind: 'positive',
    months: null,
    label: 'Self-sustaining',
    detail: 'Ending cash stays above $0 through the 12-month window',
  }
}

export function gapCashSummary(months, startingCash, safetyThreshold) {
  const forecast = cashForecast(months, startingCash, safetyThreshold)
  const flows = forecast.rows.map((row) => Number(row.netCashFlow) || 0)
  const avgMonthly = flows.length ? flows.reduce((sum, value) => sum + value, 0) / flows.length : 0
  return {
    forecast,
    avgMonthly,
    netChange: forecast.endingCash - forecast.startingCash,
    lowest: forecast.lowest,
    runway: cashRunwayStatus(forecast),
  }
}

export function cashForecast(months, startingCash, safetyThreshold) {
  const start = parseMoney(startingCash)
  const safety = parseMoney(safetyThreshold)
  let cash = start
  const rows = (months || []).map((row) => {
    const projectedRevenue = Number(row.revenue) || 0
    const projectedExpenses = Number(row.cost) || 0
    const netCashFlow = projectedRevenue - projectedExpenses
    cash += netCashFlow
    const endingCash = cash
    return {
      key: row.key,
      label: monthLabel(row.key) || row.label,
      projectedRevenue,
      projectedExpenses,
      netCashFlow,
      endingCash,
      belowSafety: endingCash < safety,
      negative: endingCash < 0,
    }
  })
  const lowest = rows.reduce((min, row) => (!min || row.endingCash < min.endingCash ? row : min), null)
  return {
    startingCash: start,
    safetyThreshold: safety,
    rows,
    lowest,
    endingCash: rows.length ? rows[rows.length - 1].endingCash : start,
    lowestIsBelowSafety: Boolean(lowest && lowest.endingCash < safety),
    anyNegative: rows.some((row) => row.negative),
  }
}
