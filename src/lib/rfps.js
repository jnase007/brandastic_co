export const RFP_STATUSES = ['New', 'Reviewing', 'In progress', 'Submitted', 'Won', 'Lost', 'Pass']

export const RFP_WORK_TYPES = [
  { id: 'all', label: 'All' },
  { id: 'websites', label: 'Websites' },
  { id: 'marketing', label: 'Marketing' },
]

export function rfpWorkTypes(rfp) {
  return Array.isArray(rfp?.workTypes) ? rfp.workTypes.filter((type) => type === 'websites' || type === 'marketing') : []
}

export function workTypeLabel(rfp) {
  const types = rfpWorkTypes(rfp)
  const labels = []
  if (types.includes('websites')) labels.push('Websites')
  if (types.includes('marketing')) labels.push('Marketing')
  return labels.join(' · ')
}

export const RFP_PLATFORMS = {
  wordpress: 'WordPress required',
  open: 'Open / CMS of our choice',
  other: 'Other platform required',
  unknown: 'Unknown',
}

export function isWebsiteRfp(rfp) {
  return rfpWorkTypes(rfp).includes('websites')
}

export function isNonWordpressWebsite(rfp) {
  return isWebsiteRfp(rfp) && rfp?.platform === 'other'
}

export function platformLabel(rfp) {
  if (!isWebsiteRfp(rfp)) return ''
  if (rfp.platform === 'other') {
    return rfp.requiredPlatform ? `Other platform required: ${rfp.requiredPlatform}` : RFP_PLATFORMS.other
  }
  if (rfp.platformLabel) return rfp.platformLabel
  return RFP_PLATFORMS[rfp.platform] || RFP_PLATFORMS.unknown
}

export function notAFitLabel(rfp) {
  if (!isNonWordpressWebsite(rfp)) return ''
  return `Not a fit: requires ${rfp.requiredPlatform || 'another platform'}`
}

export function matchesWorkType(rfp, workType) {
  if (!workType || workType === 'all') return true
  if (workType === 'websites') return isWebsiteRfp(rfp) && !isNonWordpressWebsite(rfp)
  return rfpWorkTypes(rfp).includes(workType)
}

export const RFP_SECTORS = [
  { id: 'all', label: 'All' },
  { id: 'education', label: 'Education' },
  { id: 'non-education', label: 'Non-education' },
]

export function rfpSector(rfp) {
  return rfp?.sector === 'Non-education' ? 'Non-education' : 'Education'
}

export function matchesSector(rfp, sector) {
  if (!sector || sector === 'all') return true
  if (sector === 'education') return rfpSector(rfp) === 'Education'
  if (sector === 'non-education') return rfpSector(rfp) === 'Non-education'
  return true
}

export function countRfpsBySector(rfps) {
  const counts = { all: rfps.length, education: 0, 'non-education': 0 }
  for (const rfp of rfps) {
    if (rfpSector(rfp) === 'Non-education') counts['non-education'] += 1
    else counts.education += 1
  }
  return counts
}

export function countRfpsByWorkType(rfps) {
  const counts = { all: rfps.length, websites: 0, marketing: 0, both: 0 }
  for (const rfp of rfps) {
    const types = rfpWorkTypes(rfp)
    const hasWebsites = types.includes('websites') && !isNonWordpressWebsite(rfp)
    const hasMarketing = types.includes('marketing')
    if (hasWebsites) counts.websites += 1
    if (hasMarketing) counts.marketing += 1
    if (hasWebsites && hasMarketing) counts.both += 1
  }
  return counts
}

const URGENCY_RANK = { red: 0, amber: 1, green: 2 }

export function calendarDaysUntil(isoDate, now = new Date()) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const due = new Date(year, month - 1, day)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((due.getTime() - today.getTime()) / 86400000)
}

export function urgencyForDays(days) {
  if (days <= 10) return 'red'
  if (days <= 30) return 'amber'
  return 'green'
}

export function localIso(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function zoneOffset(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const map = {}
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value
  }
  const asUtc = Date.UTC(+map.year, +map.month - 1, +map.day, +map.hour % 24, +map.minute, +map.second)
  return asUtc - date.getTime()
}

export function pacificEndOfDay(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  let utc = Date.UTC(year, month - 1, day, 23, 59, 59)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const next = Date.UTC(year, month - 1, day, 23, 59, 59) - zoneOffset(new Date(utc), 'America/Los_Angeles')
    if (next === utc) break
    utc = next
  }
  return utc
}

export function deadlineInstant(rfp) {
  if (rfp.dueAt) return Date.parse(rfp.dueAt)
  return pacificEndOfDay(rfp.dueDate)
}

export function isPastDue(rfp, now = new Date()) {
  return now.getTime() >= deadlineInstant(rfp)
}

function instantPast(at, date, now) {
  if (at) return now.getTime() >= Date.parse(at)
  return calendarDaysUntil(date, now) < 0
}

export function decorateRfp(rfp, now = new Date()) {
  const past = isPastDue(rfp, now)
  const daysLeft = calendarDaysUntil(rfp.dueDate, now)
  return {
    ...rfp,
    past,
    daysLeft,
    urgency: past ? 'closed' : urgencyForDays(daysLeft),
  }
}

export function summarizeRfps(rfps, now = new Date()) {
  const decorated = rfps.map((rfp) => decorateRfp(rfp, now))
  const open = decorated.filter((rfp) => !rfp.past)
  const closed = decorated.filter((rfp) => rfp.past)
  const dueSoon = open.filter((rfp) => rfp.daysLeft <= 14)
  const inProgress = open.filter((rfp) => rfp.status === 'In progress')
  const next = [...open].sort((a, b) => String(a.dueAt || a.dueDate).localeCompare(String(b.dueAt || b.dueDate)))[0] || null
  return { open, closed, dueSoon, inProgress, next }
}

export function matchesRfpFilters(rfp, filters) {
  if (filters.fit && filters.fit !== 'all' && String(rfp.fit) !== String(filters.fit)) return false
  if (filters.status && filters.status !== 'all' && rfp.status !== filters.status) return false
  if (filters.state && filters.state !== 'all' && rfp.state !== filters.state) return false
  if (filters.workType && !matchesWorkType(rfp, filters.workType)) return false
  if (filters.sector && !matchesSector(rfp, filters.sector)) return false
  if (filters.date && rfp.dueDate !== filters.date && !(rfp.milestones || []).some((item) => item.date === filters.date)) return false
  return true
}

export function sortRfps(rows, key, direction) {
  const factor = direction === 'desc' ? -1 : 1
  const value = {
    agency: (row) => row.agency,
    title: (row) => row.title,
    state: (row) => row.state,
    solicitation: (row) => row.solicitationNumber,
    due: (row) => row.dueAt || row.dueDate,
    days: (row) => row.daysLeft,
    fit: (row) => row.fit,
    status: (row) => row.status,
  }[key] || ((row) => row.dueAt || row.dueDate)
  return [...rows].sort((a, b) => {
    const left = value(a)
    const right = value(b)
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * factor
    return String(left).localeCompare(String(right), undefined, { numeric: true }) * factor
  })
}

export function formatCountdown(targetIso, now = new Date()) {
  const remaining = Date.parse(targetIso) - now.getTime()
  if (!Number.isFinite(remaining) || remaining <= 0) return 'Due now'
  const totalMinutes = Math.floor(remaining / 60000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function daysLeftLabel(days) {
  if (days < 0) return 'Past due'
  if (days === 0) return 'Due today'
  if (days === 1) return '1 day'
  return `${days} days`
}

export function formatRfpDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(year, month - 1, day))
}

export function formatRfpDateLong(isoDate) {
  if (!isoDate) return ''
  const [year, month, day] = String(isoDate).split('-').map(Number)
  if (!year || !month || !day) return ''
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(year, month - 1, day))
}

const DUE_MONTH_TONES = {
  12: 'rose',
  1: 'sky',
  2: 'teal',
  3: 'amber',
}

/** Month pill tone for a due date. December rose, January sky, February teal, March amber, April onward violet. */
export function dueMonthMeta(isoDate) {
  const month = Number(String(isoDate || '').slice(5, 7))
  const name = month >= 1 && month <= 12
    ? new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(2000, month - 1, 1))
    : ''
  return {
    month,
    name,
    tone: DUE_MONTH_TONES[month] || 'violet',
  }
}

export function formatWeekday(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(year, month - 1, day))
}

export function formatMonth(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

export function telHref(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : ''
}

export function upcomingEvents(rfps, now = new Date()) {
  const events = []
  for (const rfp of rfps) {
    if (!isPastDue(rfp, now)) {
      const daysLeft = calendarDaysUntil(rfp.dueDate, now)
      events.push({
        id: `${rfp.id}-due`,
        rfpId: rfp.id,
        shortName: rfp.shortName,
        kind: 'proposal',
        label: 'Proposal due',
        date: rfp.dueDate,
        timeLabel: rfp.dueTimePt,
        daysLeft,
        urgency: urgencyForDays(daysLeft),
      })
    }
    for (const milestone of rfp.milestones || []) {
      if (instantPast(milestone.at, milestone.date, now)) continue
      const daysLeft = calendarDaysUntil(milestone.date, now)
      events.push({
        id: `${rfp.id}-${milestone.id}`,
        rfpId: rfp.id,
        shortName: rfp.shortName,
        kind: milestone.kind,
        label: milestone.label,
        date: milestone.date,
        timeLabel: milestone.timeLabel || '',
        daysLeft,
        urgency: urgencyForDays(daysLeft),
      })
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label) || a.shortName.localeCompare(b.shortName))
  return events
}

export function groupEventsByDate(events) {
  const groups = []
  for (const event of events) {
    let group = groups.find((item) => item.date === event.date)
    if (!group) {
      group = { date: event.date, daysLeft: event.daysLeft, urgency: event.urgency, items: [] }
      groups.push(group)
    }
    group.items.push(event)
    if (URGENCY_RANK[event.urgency] < URGENCY_RANK[group.urgency]) group.urgency = event.urgency
  }
  return groups
}

export function monthsSpanned(dates) {
  if (!dates.length) return []
  const sorted = [...dates].sort()
  let [year, month] = sorted[0].slice(0, 7).split('-').map(Number)
  const [endYear, endMonth] = sorted[sorted.length - 1].slice(0, 7).split('-').map(Number)
  const months = []
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`)
    month += 1
    if (month === 13) {
      month = 1
      year += 1
    }
  }
  return months
}

export function shiftMonth(yearMonth, delta) {
  let [year, month] = yearMonth.split('-').map(Number)
  month += delta
  while (month > 12) {
    month -= 12
    year += 1
  }
  while (month < 1) {
    month += 12
    year -= 1
  }
  return `${year}-${String(month).padStart(2, '0')}`
}

/** Two months at a time, never past the last month. */
export function visibleCalendarMonths(startMonth, lastMonth, count = 2) {
  const months = []
  let current = startMonth
  for (let index = 0; index < count && current <= lastMonth; index += 1) {
    months.push(current)
    current = shiftMonth(current, 1)
  }
  return months
}

export function parseMonthWindow(label) {
  const match = String(label || '').match(/(\d{4}-\d{2})(?:\s+to\s+(\d{4}-\d{2}))?/)
  if (!match) return []
  if (!match[2]) return [match[1]]
  return monthsSpanned([`${match[1]}-01`, `${match[2]}-01`])
}

export function formatExpectedWindow(label) {
  const months = parseMonthWindow(label)
  if (months.length === 0) return String(label || '')
  if (months.length === 1) return formatMonth(months[0])
  const start = formatMonth(months[0]).replace(/ \d{4}$/, '')
  return `${start}–${formatMonth(months[months.length - 1])}`
}

export function monthMatrix(yearMonth) {
  const [year, month] = yearMonth.split('-').map(Number)
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const count = new Date(year, month, 0).getDate()
  const cells = Array(firstWeekday).fill(null)
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${yearMonth}-${String(day).padStart(2, '0')}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function pacificClock(isoInstant) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(isoInstant))
}

const DOC_GROUP_RULES = [
  { label: 'RFP document', test: (type) => type === 'rfp document' },
  { label: 'Response draft', test: (type) => type.startsWith('response draft') },
  { label: 'Questions', test: (type) => type.startsWith('question') },
  { label: 'Deck', test: (type) => type === 'deck' },
  { label: 'Pricing', test: (type) => type === 'pricing' },
  { label: 'Forms', test: (type) => type === 'form' || type === 'forms' },
  { label: 'Folder', test: (type) => type === 'folder' },
]

/** Groups longer than this collapse behind a "Forms (11)" style toggle. */
export const DOC_GROUP_COLLAPSE_MIN = 4

function cleanDoc(doc) {
  if (!doc || typeof doc !== 'object' || doc.url == null) return null
  const url = String(doc.url).trim()
  const title = String(doc.title || '').trim()
  if (!url || !title) return null
  return { title, url, type: String(doc.type || '').trim() }
}

export function rfpDocEntries(rfp) {
  const docs = (Array.isArray(rfp?.docs) ? rfp.docs : []).map(cleanDoc).filter(Boolean)
  const folder = rfp?.folder == null ? '' : String(rfp.folder).trim()
  if (folder && !docs.some((doc) => doc.url === folder)) {
    docs.push({
      title: rfp.shortName ? `${rfp.shortName} folder` : 'Drive folder',
      url: folder,
      type: 'folder',
    })
  }
  return docs
}

export function groupDocEntries(docs) {
  const clean = (Array.isArray(docs) ? docs : []).map(cleanDoc).filter(Boolean)
  const buckets = new Map()
  const extras = []
  for (const doc of clean) {
    const type = doc.type.toLowerCase()
    const rule = DOC_GROUP_RULES.find((item) => item.test(type))
    const label = rule ? rule.label : (doc.type || 'Docs')
    if (!buckets.has(label)) buckets.set(label, [])
    buckets.get(label).push(doc)
    if (!rule && !extras.includes(label)) extras.push(label)
  }
  const groups = []
  for (const rule of DOC_GROUP_RULES) {
    const items = buckets.get(rule.label)
    if (items?.length) groups.push({ label: rule.label, docs: items, collapsed: items.length >= DOC_GROUP_COLLAPSE_MIN })
  }
  for (const label of extras) {
    const items = buckets.get(label)
    groups.push({ label, docs: items, collapsed: items.length >= DOC_GROUP_COLLAPSE_MIN })
  }
  return groups
}

export function groupRfpDocs(rfp) {
  const groups = groupDocEntries(rfpDocEntries(rfp))
  if (rfp?.id !== 'katy-rfp-2606ab') return groups
  const lead = groups.findIndex((group) => group.label === 'Response draft')
  if (lead <= 0) return groups
  return [groups[lead], ...groups.slice(0, lead), ...groups.slice(lead + 1)]
}
