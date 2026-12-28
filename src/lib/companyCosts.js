import { expenseAllocationSummary } from './qboExpenseAllocation.js'
import { QBO_DEBTS } from './qboSnapshot.js'

const WEEKS = 52 / 12
const TAX = 0.062 + 0.0145 + 0.006 + 0.034 + 0.001

export const QBO_ALLOCATION_BASELINE_MONTH = '2026-10'
export const QBO_ALLOCATION_TOTAL = expenseAllocationSummary().total
export const QBO_SBA_MONTHLY_PAYMENT = QBO_DEBTS.sbaMonthlyPaydown
export const COMPANY_MONTHLY_COST_BASE = QBO_ALLOCATION_TOTAL + QBO_SBA_MONTHLY_PAYMENT
export const QBO_INTUIT_FINAL_PAYMENT = 7635
export const QBO_INTUIT_FINAL_PAYMENT_MONTH = '2026-12'
export const INTUIT_PAYOFF_NOTE = 'Intuit loan paid off, final payment Dec 2026.'
export const COST_SOURCE_FOOTNOTE =
  'Cost source: QuickBooks Aug–Oct 2026 allocation $134,880/mo plus the SBA EIDL payment $9,904. Break-even from Jan 2027 is $144,784/mo. Intuit loan paid off, final payment Dec 2026. Staff already in that allocation is not added again. Hires or departures after Oct 2026 adjust the base. Parents’ loan is excluded.'

export function intuitPaymentForMonth(month) {
  return monthKey(month) === QBO_INTUIT_FINAL_PAYMENT_MONTH ? QBO_INTUIT_FINAL_PAYMENT : 0
}

function monthKey(value) {
  const text = String(value || '').slice(0, 7)
  return /^\d{4}-\d{2}$/.test(text) ? text : ''
}

export function staffMonthlyCost(row, raisePct = 0) {
  const hourly = Number(row?.hourly ?? row?.hourly_cost) || 0
  const contractor = String(row?.worker_type || row?.role || '').toLowerCase() === 'contractor'
  const weekly = Number(row?.weekly_capacity) > 0 ? Number(row.weekly_capacity) : 40
  const pay = (contractor ? hourly * weekly * WEEKS : hourly * 160) * (1 + raisePct / 100)
  return contractor ? pay : pay * (1 + TAX)
}

export function rosterChangeCost(people, targetMonth) {
  const month = monthKey(targetMonth)
  if (!month) return 0
  return (people || []).reduce((sum, row) => {
    const start = monthKey(row.start_date || row.startDate)
    const end = monthKey(row.end_date || row.endDate)
    const cost = staffMonthlyCost(row, 0)
    if (start && start > QBO_ALLOCATION_BASELINE_MONTH && month >= start && (!end || month <= end)) {
      return sum + cost
    }
    const inBaseline = !start || start <= QBO_ALLOCATION_BASELINE_MONTH
    if (inBaseline && end && end >= QBO_ALLOCATION_BASELINE_MONTH && month > end) {
      return sum - cost
    }
    return sum
  }, 0)
}

export function companyMonthCost({
  people = [],
  month,
  extraCosts = 0,
  sbaPayment = QBO_SBA_MONTHLY_PAYMENT,
  raiseExtra = 0,
  hireCost = 0,
} = {}) {
  const allocation = QBO_ALLOCATION_TOTAL
  const rosterDelta = rosterChangeCost(people, month)
  const sba = Number(sbaPayment) || 0
  const extra = Number(extraCosts) || 0
  const raises = Number(raiseExtra) || 0
  const hire = Number(hireCost) || 0
  const intuit = intuitPaymentForMonth(month)
  return {
    allocation,
    sba,
    extra,
    rosterDelta,
    raiseExtra: raises,
    hireCost: hire,
    intuit,
    staff: (expenseAllocationSummary().rows.find((row) => row.id === 'w2')?.amount || 0)
      + (expenseAllocationSummary().rows.find((row) => row.id === 'contractors')?.amount || 0)
      + rosterDelta
      + raises
      + hire,
    total: allocation + sba + extra + rosterDelta + raises + hire + intuit,
  }
}
