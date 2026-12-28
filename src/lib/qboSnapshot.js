export const QBO_SNAPSHOT_LABEL = 'QuickBooks Online · Dec 28, 2026'
export const QBO_POSITIVE_BANK_CASH = 143908
export const QBO_POSITIVE_BANK_CASH_EXACT = 143908.34
export const QBO_LINE_OF_CREDIT = -74794
export const QBO_LINE_OF_CREDIT_EXACT = -74793.73
export const QBO_NET_BANK_CASH = 69115
export const QBO_NET_BANK_CASH_EXACT = 69114.61
export const QBO_ACCOUNTS_RECEIVABLE = 94164
export const QBO_AR_OVERDUE = 62676
export const QBO_CREDIT_CARDS = 37988
export const QBO_ROSTER_MONTHLY = 118723
export const QBO_ROSTER_ANNUAL = 1424676
export const QBO_ROSTER_PAYING_CLIENTS = 23
export const QBO_YTD_AVG_INVOICING = 134230
export const QBO_YTD_INVOICING = 1610762
export const QBO_INVOICING_GAP = QBO_YTD_AVG_INVOICING - QBO_ROSTER_MONTHLY
export const OLD_DEFAULT_STARTING_CASH = '75,000'
export const QBO_STARTING_CASH = '143,908'
export const QBO_NET_LOC_STARTING_CASH = '69,115'
export const QBO_OTHER_MONTHLY = '11,531'
export const QBO_OTHER_MONTHLY_EXACT = 11531.23
export const QBO_SEP_NOV_TOTAL_SALES = 130254
export const QBO_DEC_INVOICED = 146371
export const QBO_DEC_LATE_FEES = 2897
export const QBO_DEC_BILLING = QBO_DEC_INVOICED - QBO_DEC_LATE_FEES
export const QBO_JUL_NOV_OTHER_MONTHLY = 20076
export const DEFAULT_OVERHEAD = '0'
export const OLD_DEFAULT_OVERHEAD = '40,000'
export const OLD_DEFAULT_OVERHEAD_ALL_IN = '50,000'

export const QBO_BANK_ACCOUNTS = [
  { name: 'Operating Checking', amount: 99634 },
  { name: 'WF Checking', amount: 24375 },
  { name: 'WF SBA 2', amount: 10715 },
  { name: 'PayPal', amount: 5605 },
  { name: 'WF Savings', amount: 3580 },
]

export const QBO_INVOICING_MONTHS = [
  { key: '2026-09', label: 'Sep 2026', amount: 128801 },
  { key: '2026-10', label: 'Oct 2026', amount: 127516 },
  { key: '2026-11', label: 'Nov 2026', amount: 134446 },
  { key: '2026-12', label: 'Dec 1–28, 2026', amount: 146371 },
]

export const QBO_BURN = {
  bankCashBurn: -22350,
  runwayBankMonths: 6.4,
  runwayNetLocMonths: 3.1,
  accrualNetIncome: -7457,
  ytdAccrualNetIncome: 231481,
  ytdCashNetIncome: 192408,
}

export const QBO_DEBTS = {
  sbaBalance: 1641947,
  sbaMonthlyPaydown: 9904,
  sbaMonthlyPayment: 9904,
  parentsBalance: 195374,
  parentsAsOf: 'Dec 9, 2026',
  parentsMonthly: 13000,
  parentsPaymentsLeft: 27,
  parentsPayoff: 'Mar 31, 2029',
}

export const QBO_IMPLIED_COST = {
  sepNovAvg: 137712,
  julNovAvg: 132456,
  months: [
    { key: '2026-09', label: 'Sep 2026', amount: 119512 },
    { key: '2026-10', label: 'Oct 2026', amount: 152981 },
    { key: '2026-11', label: 'Nov 2026', amount: 140642 },
  ],
}

export const QBO_PNL_BLOCKED_NOTE =
  'QBO line-by-line P&L expense breakdown is currently blocked because QuickBooks requires Industry in Company Settings (profile_info_required). Adding Industry in QuickBooks Company Settings unlocks the categorized P&L expense breakdown.'

export function isUnsetStartingCash(value) {
  const text = String(value ?? '').trim()
  return !text || text === OLD_DEFAULT_STARTING_CASH || text === '75000'
}

export function startingCashOrQboDefault(value) {
  return isUnsetStartingCash(value) ? QBO_STARTING_CASH : String(value)
}

export function otherMonthlyOrQboDefault(value) {
  const text = String(value ?? '').trim()
  return text ? text : QBO_OTHER_MONTHLY
}

export function overheadOrSettingsDefault(value) {
  const text = String(value ?? '').trim()
  if (!text || text === OLD_DEFAULT_OVERHEAD || text === OLD_DEFAULT_OVERHEAD_ALL_IN || text === '40000' || text === '50000') {
    return DEFAULT_OVERHEAD
  }
  return text
}
