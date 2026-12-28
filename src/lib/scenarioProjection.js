import { amountInMonth } from './scenarioClients.js'
import { expenseAllocationSummary } from './qboExpenseAllocation.js'
import { QBO_DEC_BILLING } from './qboSnapshot.js'
import { forecastMonthlyRevenue } from './scenarioBreakEven.js'
import {
  COST_SOURCE_FOOTNOTE,
  QBO_SBA_MONTHLY_PAYMENT,
  companyMonthCost,
  staffMonthlyCost,
} from './companyCosts.js'

export const SCENARIO_COST_MODEL = 'allocation-v1'
export const DEFAULT_EXTRA_MONTHLY_COSTS = '0'
export { COST_SOURCE_FOOTNOTE, QBO_SBA_MONTHLY_PAYMENT }
export const QBO_SBA_LOAN_NUMBER = '5938828102'
export const QBO_INTUIT_FINANCING_DEBIT = 7635

function num(value) {
  return Number(String(value || '').replace(/[$,]/g, '')) || 0
}

function trueMonthly(row, raisePct = 0) {
  return staffMonthlyCost(row, raisePct)
}

function futureInMonth(row, key) {
  if (row.from && key < row.from) return 0
  if (row.end && key > row.end) return 0
  return num(row.monthly)
}

export function extraCostsOrZero(value, costModel) {
  if (costModel !== SCENARIO_COST_MODEL) return DEFAULT_EXTRA_MONTHLY_COSTS
  const text = String(value ?? '').trim()
  return text || DEFAULT_EXTRA_MONTHLY_COSTS
}

export function sbaPaymentOrDefault(value) {
  const text = String(value ?? '').trim()
  return text ? text : String(QBO_SBA_MONTHLY_PAYMENT)
}

export function buildScenarioProjection({
  people = [],
  cashClients = [],
  clientEnds = {},
  clientPlans = {},
  futureClients = [],
  extraClient = '',
  hireAmount = '',
  hireFrom = '',
  extraCosts = DEFAULT_EXTRA_MONTHLY_COSTS,
  sbaPayment = String(QBO_SBA_MONTHLY_PAYMENT),
  raiseFrom = '',
  raiseUntil = '',
  raises = {},
  now = new Date(),
} = {}) {
  const extra = num(extraClient)
  const extraMonthlyCosts = num(extraCosts)
  const sba = num(sbaPayment)
  const allocation = expenseAllocationSummary()
  const hasRaises = Object.values(raises).some((value) => Number(value) > 0)
  const months = []
  const peopleNow = people.reduce((sum, row) => sum + trueMonthly(row, 0), 0)

  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const raised = hasRaises && Boolean(raiseFrom) && key >= raiseFrom && (!raiseUntil || key <= raiseUntil)
    const peopleRaised = people.reduce((sum, row) => {
      const raisePct = raised && String(row.worker_type || '').toLowerCase() !== 'contractor' ? Number(raises[row.id || row.name] || 0) : 0
      return sum + trueMonthly(row, raisePct)
    }, 0)
    const hire = (!hireFrom || key >= hireFrom) ? num(hireAmount) : 0
    const raisePctOn = raised ? Number(Object.values(raises).find((value) => Number(value) > 0) || 0) : 0
    const raiseExtra = Math.max(0, peopleRaised - peopleNow)
    const hireCost = hire * (1 + raisePctOn / 100)
    const retainersMo = cashClients.reduce((sum, client) => {
      const plan = {
        end: clientPlans[client.id]?.end || clientEnds[client.id] || '',
        nextFrom: clientPlans[client.id]?.nextFrom || '',
        nextAmount: clientPlans[client.id]?.nextAmount || '',
      }
      return sum + amountInMonth(client.monthly, key, plan)
    }, 0)
    const later = futureClients.reduce((sum, row) => sum + futureInMonth(row, key), 0)
    const baselineRetainers = cashClients.reduce((sum, client) => sum + (Number(client.monthly) || 0), 0)
    const revenue = forecastMonthlyRevenue({
      retainerMonthly: retainersMo,
      baselineRetainerMonthly: baselineRetainers,
      laterMonthly: later,
      extraMonthly: extra,
      billing: QBO_DEC_BILLING,
    })
    const costs = companyMonthCost({
      people,
      month: key,
      extraCosts: extraMonthlyCosts,
      sbaPayment: sba,
      raiseExtra,
      hireCost,
    })
    const cost = costs.total
    const profit = revenue - cost
    months.push({
      key,
      label: date.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
      staff: costs.staff,
      overhead: extraMonthlyCosts,
      rosterDelta: costs.rosterDelta,
      retainers: retainersMo,
      other: 0,
      allocation: allocation.total,
      extraCosts: extraMonthlyCosts,
      sba,
      intuit: costs.intuit,
      raiseExtra,
      hireCost,
      cost,
      revenue,
      profit,
      margin: revenue > 0 ? profit / revenue : null,
      raised,
    })
  }

  const avg = (key) => months.reduce((sum, row) => sum + row[key], 0) / months.length
  const avgProfit = avg('profit')
  const avgRevenue = avg('revenue')
  const avgCost = avg('cost')
  const avgMargin = avgRevenue > 0 ? avgProfit / avgRevenue : null
  const minProfit = Math.min(...months.map((row) => row.profit))
  const forward = months.find((row) => row.key >= '2027-01') || months[0]

  return {
    months,
    avgProfit,
    avgRevenue,
    avgCost,
    avgMargin,
    minProfit,
    forwardCost: forward?.cost ?? 0,
    forwardRevenue: forward?.revenue ?? 0,
    forwardProfit: (forward?.revenue ?? 0) - (forward?.cost ?? 0),
    other: 0,
    allocation,
    gapLines: gapBreakdownLines({
      revenue: forward?.revenue ?? avgRevenue,
      allocation,
      extraCosts: forward?.extraCosts ?? avg('extraCosts'),
      sba: forward?.sba ?? avg('sba'),
      raiseExtra: forward?.raiseExtra ?? avg('raiseExtra'),
      hireCost: forward?.hireCost ?? avg('hireCost'),
      rosterDelta: forward?.rosterDelta ?? avg('rosterDelta'),
      gap: (forward?.revenue ?? 0) - (forward?.cost ?? 0),
    }),
  }
}

export function gapBreakdownLines({
  revenue,
  allocation = expenseAllocationSummary(),
  extraCosts = 0,
  sba = QBO_SBA_MONTHLY_PAYMENT,
  raiseExtra = 0,
  hireCost = 0,
  rosterDelta = 0,
  gap,
} = {}) {
  const lines = [
    { id: 'revenue', label: 'Monthly revenue', amount: revenue, kind: 'in' },
    ...allocation.rows.map((row) => ({
      id: row.id,
      label: row.name,
      amount: row.amount,
      kind: 'out',
    })),
  ]
  if (extraCosts) {
    lines.push({
      id: 'extra',
      label: 'Extra monthly costs not in QuickBooks',
      amount: extraCosts,
      kind: 'out',
    })
  }
  if (raiseExtra) {
    lines.push({
      id: 'raises',
      label: 'Raises above the QuickBooks W-2 average',
      amount: raiseExtra,
      kind: 'out',
    })
  }
  if (hireCost) {
    lines.push({
      id: 'hire',
      label: 'New hire not in the QuickBooks average',
      amount: hireCost,
      kind: 'out',
    })
  }
  if (rosterDelta) {
    lines.push({
      id: 'roster',
      label: rosterDelta > 0 ? 'Staff hired after Oct 2026' : 'Staff departed after Oct 2026',
      amount: Math.abs(rosterDelta),
      kind: rosterDelta > 0 ? 'out' : 'in-adjust',
    })
  }
  lines.push({
    id: 'sba',
    label: `SBA EIDL payment · loan #${QBO_SBA_LOAN_NUMBER}`,
    amount: sba,
    kind: 'out',
    detail: 'Not in the allocation. Intuit Financing is paid off and is not this SBA payment.',
  })
  const computedGap = revenue
    - lines.filter((line) => line.kind === 'out').reduce((sum, line) => sum + line.amount, 0)
    + lines.filter((line) => line.kind === 'in-adjust').reduce((sum, line) => sum + line.amount, 0)
  lines.push({
    id: 'gap',
    label: 'Monthly gap',
    amount: gap == null ? computedGap : gap,
    kind: 'gap',
  })
  return lines
}
