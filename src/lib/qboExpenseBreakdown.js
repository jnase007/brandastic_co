import { isUnassignedRate } from './unassignedRate.js'
import { QBO_DEBTS, QBO_PNL_BLOCKED_NOTE } from './qboSnapshot.js'
import { expenseAllocationSummary } from './qboExpenseAllocation.js'

const WEEKS = 52 / 12

export const QBO_CONTRACTOR_GROSS = 23459
export const QBO_CONTRACTOR_NET = 21736
export const QBO_CONTRACTOR_CREDIT = -1723

export const QBO_CONTRACTOR_PAYEES = [
  {
    id: 'gusto',
    name: 'GUSTO CND',
    amount: 17780,
    detail: 'About 6 contractors paid twice a month through Gusto. QuickBooks has no names on these lines.',
  },
  {
    id: 'near',
    name: 'Hire with Near',
    amount: 3161,
    matchNames: ['clara'],
    detail: 'Clara',
  },
  {
    id: 'zangwill',
    name: 'Brad Zangwill Photography',
    amount: 2000,
    matchNames: ['brad zangwill', 'zangwill'],
  },
  {
    id: 'venmo',
    name: 'Venmo',
    amount: 518,
  },
  {
    id: 'higlobe',
    name: 'CF*Higlobe',
    amount: -1723,
    credit: true,
    detail: 'QuickBooks credit / refund, not an expense',
  },
]

function compactName(value) {
  return String(value || '').trim().toLowerCase()
}

export function contractorPlannedMonthly(row) {
  const hourly = Number(row?.hourly) || 0
  if (hourly <= 0) return 0
  const weekly = Number(row?.weekly_capacity) > 0 ? Number(row.weekly_capacity) : 40
  return Math.round(hourly * weekly * WEEKS)
}

export function rosterContractors(rows) {
  return (rows || [])
    .filter((row) => String(row.worker_type || row.workerType || '').toLowerCase() === 'contractor')
    .filter((row) => !isUnassignedRate(row.name))
    .map((row) => ({
      id: row.id || row.name,
      name: row.name,
      role: row.role || row.position_title || 'Contractor',
      hourly: Number(row.hourly) || 0,
      weeklyCapacity: Number(row.weekly_capacity ?? row.weeklyCapacity) || 0,
      plannedMonthly: contractorPlannedMonthly(row),
    }))
    .sort((a, b) => b.plannedMonthly - a.plannedMonthly || a.name.localeCompare(b.name))
}

function matchRoster(payee, contractors) {
  const needles = payee.matchNames || []
  if (!needles.length) return null
  return contractors.find((row) => needles.some((needle) => compactName(row.name).includes(needle))) || null
}

export function contractorBreakdown(laborRows = []) {
  const contractors = rosterContractors(laborRows)
  const claimed = new Set()
  const payees = [...QBO_CONTRACTOR_PAYEES]
    .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
    .map((payee) => {
      const match = matchRoster(payee, contractors)
      if (match) claimed.add(compactName(match.name))
      return {
        ...payee,
        person: match,
      }
    })

  const gustoPeople = contractors.filter((row) => !claimed.has(compactName(row.name)))
  const gustoPayee = payees.find((row) => row.id === 'gusto')
  const gustoNamedMonthly = gustoPeople.reduce((sum, row) => sum + row.plannedMonthly, 0)

  return {
    gross: QBO_CONTRACTOR_GROSS,
    net: QBO_CONTRACTOR_NET,
    credit: QBO_CONTRACTOR_CREDIT,
    payees,
    gustoPeople,
    gustoUnnamed: {
      name: 'Gusto contractor (unnamed in QuickBooks)',
      amount: gustoPayee?.amount || 0,
      detail: 'QuickBooks GUSTO CND lines have no contractor names. Named people below come from the labor-rates roster.',
    },
    gustoNamedMonthly,
  }
}

function softwareItemsFromSubscriptions(subscriptions) {
  const rows = Array.isArray(subscriptions) ? subscriptions : []
  return rows
    .filter((row) => {
      const group = String(row.group || '')
      const status = String(row.status || 'active')
      return (group === 'software_saas' || group === 'hosting_domains' || /software|saas|hosting/i.test(row.category_or_account || ''))
        && status !== 'stopped'
    })
    .map((row) => ({
      id: row.vendor || row.name,
      name: row.vendor || row.name || 'Software vendor',
      amount: Number(row.typical_monthly_amount ?? row.average_monthly_amount ?? row.latest_charge) || 0,
      detail: row.notes || row.category_or_account || 'Billing subscriptions feed',
      source: 'billing-subscriptions',
    }))
    .filter((row) => row.amount !== 0)
    .sort((a, b) => b.amount - a.amount)
}

export function categoryBreakdown(categoryId, { laborRows = [], subscriptions = [] } = {}) {
  const summary = expenseAllocationSummary()
  const category = summary.rows.find((row) => row.id === categoryId)
  if (!category) return null

  if (categoryId === 'contractors') {
    const contractors = contractorBreakdown(laborRows)
    return {
      category,
      items: contractors.payees.map((payee) => ({
        id: payee.id,
        name: payee.id === 'gusto' ? 'Gusto contractor (unnamed in QuickBooks)' : payee.person?.name || payee.name,
        amount: payee.amount,
        detail: [
          payee.name,
          payee.detail,
          payee.person ? `${payee.person.role} · $${payee.person.hourly}/hr · ${payee.person.weeklyCapacity || 40} hrs/wk planned` : '',
        ].filter(Boolean).join(' · '),
        credit: Boolean(payee.credit),
      })),
      extra: contractors,
    }
  }

  if (categoryId === 'software') {
    const items = softwareItemsFromSubscriptions(subscriptions)
    return {
      category,
      items,
      note: items.length
        ? 'Vendor lines come from the QuickBooks billing subscriptions feed already wired into the app. Those run-rates can differ from the $8,564 Aug–Oct software average after cuts.'
        : 'Vendor-level software lines are not in the current QuickBooks snapshot. The billing subscriptions feed can fill this list when it is available.',
    }
  }

  if (categoryId === 'interest') {
    return {
      category,
      items: [
        {
          id: 'sba-payment',
          name: 'SBA loan payment',
          amount: QBO_DEBTS.sbaMonthlyPayment,
          detail: 'Monthly SBA payment from the QuickBooks snapshot. This is the full payment, not interest alone.',
        },
        {
          id: 'parents-payment',
          name: 'Parents’ loan payment',
          amount: QBO_DEBTS.parentsMonthly,
          detail: `Personal parents’ loan. Balance as of ${QBO_DEBTS.parentsAsOf}.`,
        },
      ].sort((a, b) => b.amount - a.amount),
      note: 'Interest expense on the allocation chart is the Aug–Oct QuickBooks average. The loan payments below are related obligations from the same snapshot.',
    }
  }

  if (categoryId === 'w2') {
    const employees = (laborRows || [])
      .filter((row) => String(row.worker_type || row.workerType || '').toLowerCase() !== 'contractor')
      .filter((row) => !isUnassignedRate(row.name))
      .map((row) => ({
        id: row.id || row.name,
        name: row.name,
        amount: Math.round((Number(row.hourly) || 0) * 160),
        detail: `${row.role || 'W-2 employee'} · $${Number(row.hourly) || 0}/hr · planned wages before payroll tax and Gusto`,
      }))
      .sort((a, b) => b.amount - a.amount)
    return {
      category,
      items: employees,
      note: 'Named W-2 wages come from labor rates. The $58,396 chart amount also includes payroll tax and Gusto.',
    }
  }

  if (categoryId === 'rent') {
    return {
      category,
      items: [{
        id: 'oc-tech',
        name: 'OC Tech Studio',
        amount: category.amount,
        detail: 'Rent paid to Justin’s own LLC · per month, 90-day avg',
      }],
    }
  }

  if (categoryId === 'erin') {
    return {
      category,
      items: [{
        id: 'erin',
        name: 'Erin Clancy',
        amount: category.amount,
        detail: 'Professional fees · per month, 90-day avg',
      }],
    }
  }

  return {
    category,
    items: [],
    note: QBO_PNL_BLOCKED_NOTE,
  }
}

export function allocationBreakdown({ laborRows = [], subscriptions = [] } = {}) {
  const summary = expenseAllocationSummary()
  return {
    summary,
    categories: summary.rows.map((row) => categoryBreakdown(row.id, { laborRows, subscriptions })),
  }
}
