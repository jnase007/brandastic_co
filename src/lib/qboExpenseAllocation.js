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

export const QBO_INTEREST_LINES = [
  {
    id: 'operating-interest',
    name: 'Intuit Financing QBC payment from Operating Checking 3475',
    amount: 7635,
    detail: 'Bank debit “Intuit Financing Qbc_Pmts”, 7th–9th of month. QuickBooks labeled it interest. This is not the SBA EIDL payment. Per month, 90-day avg',
  },
  {
    id: 'amex-interest',
    name: 'Amex interest',
    amount: 226,
    detail: 'Per month, 90-day avg',
  },
  {
    id: 'loc-interest',
    name: 'Line of credit interest',
    amount: 29,
    detail: 'Per month, 90-day avg',
  },
]

export const QBO_SOFTWARE_LINES = [
  { id: 'edit-crew', name: 'Edit Crew', amount: 2499 },
  { id: 'garrett', name: 'Garrett Mehrguth', amount: 997 },
  { id: 'google-workspace', name: 'Google Workspace', amount: 919 },
  { id: 'paypal', name: 'PayPal', amount: 790 },
  { id: 'atlassian', name: 'Atlassian', amount: 686 },
  { id: 'openai', name: 'OpenAI', amount: 627 },
  { id: 'kinsta', name: 'Kinsta', amount: 574 },
]

export const QBO_SUPPLIES_LINES = [
  { id: 'supplies', name: 'Supplies', amount: 3900, detail: 'About $3,900/mo · 90-day avg' },
  { id: 'auto', name: 'Auto', amount: 2100, detail: 'About $2,100/mo · 90-day avg' },
  { id: 'qb-fees', name: 'QuickBooks Payments fees', amount: 1800, detail: 'About $1,800/mo · 90-day avg' },
]

export const QBO_INSURANCE_LINES = [
  { id: 'officer-health', name: 'Officer health', amount: 3100, detail: 'About $3,100/mo · 90-day avg' },
  { id: 'business-insurance', name: 'Business insurance', amount: 1600, detail: 'About $1,600/mo · 90-day avg' },
]

export const QBO_W2_SEED = [
  { name: 'Aimee McAfee', hourly: 40.64, worker_type: 'employee', role: 'W-2 employee' },
  { name: 'Chloe Uyehara', hourly: 30.96, worker_type: 'employee', role: 'W-2 employee' },
  { name: 'Justin Nassie', hourly: 83.9, worker_type: 'employee', role: 'W-2 employee' },
  { name: 'Maxwell Gilbert', hourly: 42.12, worker_type: 'employee', role: 'W-2 employee' },
  { name: "Samantha O'Leary", hourly: 57.46, worker_type: 'employee', role: 'W-2 employee' },
  { name: 'Sandy Ortiz', hourly: 63.7, worker_type: 'employee', role: 'W-2 employee' },
  { name: 'Stacy Williams', hourly: 45.19, worker_type: 'employee', role: 'W-2 employee' },
]

export function withRemainder(lines, bucketAmount, remainderName) {
  const items = (lines || []).map((row) => ({
    ...row,
    amount: Number(row.amount) || 0,
    detail: row.detail || 'Per month, 90-day avg',
  }))
  const used = items.reduce((sum, row) => sum + row.amount, 0)
  const remainder = Math.round((Number(bucketAmount) || 0) - used)
  if (remainder > 0) {
    items.push({
      id: `${remainderName}-remainder`,
      name: remainderName,
      amount: remainder,
      detail: 'Remainder so the sub-lines total the bucket · per month, 90-day avg',
    })
  }
  return items
}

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
