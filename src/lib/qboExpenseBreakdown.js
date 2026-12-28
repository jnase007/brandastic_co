import { isUnassignedRate } from './unassignedRate.js'
import { QBO_PNL_BLOCKED_NOTE } from './qboSnapshot.js'
import {
  QBO_INSURANCE_LINES,
  QBO_INTEREST_LINES,
  QBO_SOFTWARE_LINES,
  QBO_SUPPLIES_LINES,
  QBO_W2_SEED,
  expenseAllocationSummary,
  withRemainder,
} from './qboExpenseAllocation.js'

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

const KNOWN_CONTRACTORS = new Set([
  'carlos cerda',
  'cj williams',
  'clara',
  'cory',
  'jonathan',
  'megan hahn',
  'quentin dietz',
  'melissa',
  'brad zangwill',
])

function isContractorRow(row) {
  const type = String(row?.worker_type || row?.workerType || '').toLowerCase()
  if (type === 'contractor') return true
  if (type === 'employee') return false
  return KNOWN_CONTRACTORS.has(compactName(row?.name))
}

export function rosterContractors(rows) {
  return (rows || [])
    .filter((row) => isContractorRow(row))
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
      detail: 'QuickBooks GUSTO CND lines have no contractor names. Named planned rows below are part of this $17,780, not extra cost.',
    },
    gustoNamedMonthly,
  }
}

export function categoryBreakdown(categoryId, { laborRows = [] } = {}) {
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
    return {
      category,
      items: withRemainder(QBO_SOFTWARE_LINES, category.amount, 'Other software (remainder)'),
      note: 'Vendor lines are QuickBooks Aug–Oct 90-day averages, biggest first.',
    }
  }

  if (categoryId === 'interest') {
    return {
      category,
      items: QBO_INTEREST_LINES,
      note: 'These are the QuickBooks interest components. The $7,635 Operating Checking debit is Intuit Financing, not the SBA EIDL payment. SBA principal and the personal parents’ loan are not in this bucket.',
    }
  }

  if (categoryId === 'supplies') {
    return {
      category,
      items: withRemainder(QBO_SUPPLIES_LINES, category.amount, 'Other supplies, auto & QB fees (remainder)'),
    }
  }

  if (categoryId === 'insurance') {
    return {
      category,
      items: withRemainder(QBO_INSURANCE_LINES, category.amount, 'Other insurance & officer health (remainder)'),
    }
  }

  if (categoryId === 'other-pro') {
    return {
      category,
      items: [{
        id: 'other-pro-qbo',
        name: 'Details in QuickBooks',
        amount: category.amount,
        detail: 'CPA/legal, website, travel, charity, IT, phone, and ads. Itemized vendor lines are not in the current app snapshot.',
      }],
    }
  }

  if (categoryId === 'w2') {
    const source = (laborRows || []).length ? laborRows : QBO_W2_SEED
    const employees = source
      .filter((row) => !isContractorRow(row))
      .filter((row) => !isUnassignedRate(row.name))
      .map((row) => ({
        id: row.id || row.name,
        name: row.name,
        amount: Math.round((Number(row.hourly) || 0) * 160),
        detail: `${row.role || 'W-2 employee'} · $${Number(row.hourly) || 0}/hr · planned wages from labor sheet`,
        planned: true,
      }))
      .sort((a, b) => b.amount - a.amount)
    const plannedTotal = employees.reduce((sum, row) => sum + row.amount, 0)
    const items = [...employees]
    if (plannedTotal <= category.amount) {
      items.push({
        id: 'payroll-tax-gusto',
        name: employees.length <= 2 ? 'Other W-2 staff + payroll tax + Gusto' : 'Payroll tax + Gusto',
        amount: category.amount - plannedTotal,
        detail: 'Remainder so the W-2 bucket totals $58,396/mo · per month, 90-day avg',
      })
    } else {
      items.push({
        id: 'payroll-tax-gusto',
        name: 'Payroll tax + Gusto',
        amount: 0,
        detail: 'Included in the $58,396 bucket. Planned wages above are labor-sheet math and are not added on top of the bucket.',
        planned: true,
      })
    }
    return {
      category,
      items,
      note: 'Every W-2 person on the labor-rates roster is listed. Planned wages come from the labor sheet. The bucket total stays $58,396/mo.',
      plannedExceedsBucket: plannedTotal > category.amount,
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

export function allocationBreakdown({ laborRows = [] } = {}) {
  const summary = expenseAllocationSummary()
  return {
    summary,
    categories: summary.rows.map((row) => categoryBreakdown(row.id, { laborRows })),
  }
}

export function bucketLineTotal(items) {
  return (items || [])
    .filter((row) => !row.planned)
    .reduce((sum, row) => sum + (Number(row.amount) || 0), 0)
}
