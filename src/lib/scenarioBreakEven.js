import { expenseAllocationSummary } from './qboExpenseAllocation.js'
import { QBO_SBA_MONTHLY_PAYMENT } from './companyCosts.js'
import { QBO_DEC_BILLING } from './qboSnapshot.js'

export const FEB_RAISE_MONTHLY_COST = 1436
export const DEFAULT_PARENTS_MONTHLY = 13000

function moneyNumber(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

function wholeDollars(value) {
  return Math.round(moneyNumber(value)).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
}

export function allocationRentMonthly(allocation = expenseAllocationSummary()) {
  const rent = (allocation?.rows || []).find((row) => row.id === 'rent')
  return moneyNumber(rent?.amount)
}

export function companyBreakEvenMonthly({
  allocation = expenseAllocationSummary(),
  sbaPayment = QBO_SBA_MONTHLY_PAYMENT,
  extraCosts = 0,
} = {}) {
  return moneyNumber(allocation?.total) + moneyNumber(sbaPayment) + moneyNumber(extraCosts)
}

export function forecastMonthlyRevenue({
  retainerMonthly = 0,
  baselineRetainerMonthly = 0,
  laterMonthly = 0,
  extraMonthly = 0,
  billing = QBO_DEC_BILLING,
} = {}) {
  const planned = moneyNumber(retainerMonthly)
  const baseline = moneyNumber(baselineRetainerMonthly)
  const delta = baseline > 0 ? planned - baseline : 0
  return moneyNumber(billing) + delta + moneyNumber(laterMonthly) + moneyNumber(extraMonthly)
}

export function buildBreakEvenSnapshot({
  revenue = QBO_DEC_BILLING,
  costs = companyBreakEvenMonthly(),
  rent = allocationRentMonthly(),
  parents = DEFAULT_PARENTS_MONTHLY,
  raiseCost = FEB_RAISE_MONTHLY_COST,
} = {}) {
  const monthlyRevenue = moneyNumber(revenue)
  const monthlyCosts = moneyNumber(costs)
  const rentMonthly = moneyNumber(rent)
  const parentsMonthly = moneyNumber(parents)
  const today = monthlyRevenue - monthlyCosts
  const shortfall = monthlyCosts - monthlyRevenue

  const rows = [
    {
      id: 'today-parents',
      label: `Today with rent + parents`,
      amount: today - parentsMonthly,
    },
    {
      id: 'today-no-parents',
      label: 'Today with rent, no parents',
      amount: today,
    },
    {
      id: 'leased-parents',
      label: `Office leased out (no ${wholeDollars(rentMonthly)} rent), still paying parents`,
      amount: today - parentsMonthly + rentMonthly,
    },
    {
      id: 'leased-paid-off',
      label: 'Office leased out, parents paid off',
      amount: today + rentMonthly,
    },
  ]

  return {
    revenue: monthlyRevenue,
    breakEven: monthlyCosts,
    shortfall,
    rent: rentMonthly,
    parents: parentsMonthly,
    raiseCost: moneyNumber(raiseCost),
    rows,
  }
}
