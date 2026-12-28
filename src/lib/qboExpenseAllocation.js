export const QBO_EXPENSE_ALLOCATION_PERIOD = 'Aug–Oct 2026'
export const QBO_EXPENSE_ALLOCATION_LABEL = 'QuickBooks 90-day actuals · Aug–Oct 2026 average · per month'
export const QBO_EXPENSE_ALLOCATION_NOTE = 'Anthropic excluded. Grok/xAI counted at $0.'

export const QBO_EXPENSE_ALLOCATION = [
  {
    id: 'w2',
    name: 'W-2 employees + payroll tax + Gusto',
    amount: 58396,
  },
  {
    id: 'contractors',
    name: 'Contractors',
    amount: 21736,
    detail: 'Net of the CF*Higlobe $1,723/mo credit. Gross contractor payees are $23,459/mo.',
  },
  {
    id: 'rent',
    name: 'Rent (to OC Tech Studio, Justin’s own LLC)',
    amount: 21928,
  },
  {
    id: 'software',
    name: 'Software & subscriptions',
    amount: 8564,
    detail: 'After cuts; was $13,432/mo',
  },
  {
    id: 'interest',
    name: 'Interest expense',
    amount: 7890,
  },
  {
    id: 'supplies',
    name: 'Supplies, auto & QB fees',
    amount: 7825,
  },
  {
    id: 'insurance',
    name: 'Insurance & officer health',
    amount: 4783,
  },
  {
    id: 'erin',
    name: 'Erin Clancy (professional fees)',
    amount: 2546,
  },
  {
    id: 'other-pro',
    name: 'Other professional fees & misc',
    amount: 8847,
  },
]

export function expenseAllocationSummary(rows = QBO_EXPENSE_ALLOCATION) {
  const source = Array.isArray(rows) ? rows : []
  const total = source.reduce((sum, row) => sum + (Number(row.amount) || 0), 0)
  const sorted = [...source].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0))
  return {
    period: QBO_EXPENSE_ALLOCATION_PERIOD,
    label: QBO_EXPENSE_ALLOCATION_LABEL,
    note: QBO_EXPENSE_ALLOCATION_NOTE,
    total,
    rows: sorted.map((row) => {
      const amount = Number(row.amount) || 0
      return {
        ...row,
        amount,
        pct: total > 0 ? amount / total : 0,
      }
    }),
  }
}
