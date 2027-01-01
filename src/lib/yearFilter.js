export const YEAR_OPTIONS = ['2026', '2027', 'all']
export const SPEND_YEARS = [2026, 2027]
export const SCORECARD_MONTHS = [
  { id: 1, label: 'Jan' },
  { id: 2, label: 'Feb' },
  { id: 3, label: 'Mar' },
  { id: 4, label: 'Apr' },
  { id: 5, label: 'May' },
  { id: 6, label: 'Jun' },
  { id: 7, label: 'Jul' },
  { id: 8, label: 'Aug' },
  { id: 9, label: 'Sep' },
  { id: 10, label: 'Oct' },
  { id: 11, label: 'Nov' },
  { id: 12, label: 'Dec' },
]

export function currentCalendarYear(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
  }).format(now)
}

export function parseYearParam(value, now = new Date()) {
  const text = String(value || '').trim().toLowerCase()
  if (text === 'all' || text === 'all-time' || text === 'alltime') return 'all'
  if (YEAR_OPTIONS.includes(text)) return text
  const current = currentCalendarYear(now)
  return YEAR_OPTIONS.includes(current) ? current : 'all'
}

export function yearLabel(year) {
  return year === 'all' || year == null || year === '' ? 'All time' : String(year)
}

export function recordYear(date) {
  const text = String(date || '').slice(0, 4)
  return /^\d{4}$/.test(text) ? text : null
}

export function matchesYear(date, year) {
  if (year == null || year === '' || year === 'all') return true
  return recordYear(date) === String(year)
}

export function matchesLeadYear(row, year) {
  return matchesYear(row?.first_contact_date, year)
}

export function leadMonthNumber(row) {
  const month = Number(String(row?.first_contact_date || '').slice(5, 7))
  return Number.isFinite(month) && month >= 1 && month <= 12 ? month : null
}

export function matchesLeadPeriod(row, { year = 'all', monthView = 'all' } = {}) {
  if (!matchesLeadYear(row, year)) return false
  if (monthView == null || monthView === 'all' || monthView === '') return true
  return leadMonthNumber(row) === Number(monthView)
}

export function spendMonthKey(year, monthId) {
  return `${year}-${String(monthId).padStart(2, '0')}`
}

export function spendColumns(year) {
  if (year === 'all') {
    return SPEND_YEARS.flatMap((spendYear) =>
      SCORECARD_MONTHS.map((month) => ({
        year: spendYear,
        monthId: month.id,
        key: spendMonthKey(spendYear, month.id),
        label: `${month.label} ${String(spendYear).slice(2)}`,
      })),
    )
  }
  const spendYear = Number(year)
  return SCORECARD_MONTHS.map((month) => ({
    year: spendYear,
    monthId: month.id,
    key: spendMonthKey(spendYear, month.id),
    label: month.label,
  }))
}

export function emptySpendGrid(channels) {
  const grid = {}
  for (const channel of channels) {
    grid[channel] = {}
    for (const spendYear of SPEND_YEARS) {
      for (const month of SCORECARD_MONTHS) grid[channel][spendMonthKey(spendYear, month.id)] = ''
    }
  }
  return grid
}

export function mergeSpendGrid(channels, raw) {
  const grid = emptySpendGrid(channels)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return grid
  for (const channel of channels) {
    grid[channel] = { ...grid[channel], ...(raw[channel] || {}) }
  }
  for (const [channel, months] of Object.entries(raw)) {
    if (!grid[channel] && months && typeof months === 'object') grid[channel] = { ...months }
  }
  return grid
}

export function seedSpendGrid(channels, seed, seedYear = 2026) {
  const grid = emptySpendGrid(channels)
  for (const channel of channels) {
    const row = seed[channel] || []
    row.forEach((amount, index) => {
      grid[channel][spendMonthKey(seedYear, index + 1)] = amount ? String(amount) : '0'
    })
  }
  return grid
}

export function spendAmount(grid, channel, key) {
  return Number(grid?.[channel]?.[key] || 0) || 0
}

export function spendTotal(grid, channel, year, monthView = 'all') {
  return spendColumns(year)
    .filter((column) => monthView === 'all' || column.monthId === Number(monthView))
    .reduce((sum, column) => sum + spendAmount(grid, channel, column.key), 0)
}
