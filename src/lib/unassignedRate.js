export const UNASSIGNED_RATE_NAME = 'Unassigned'
export const UNASSIGNED_HOURLY = 50

export function isUnassignedRate(name) {
  return String(name || '').trim().toLowerCase() === 'unassigned'
}

export function weeklyCapacityForSave(row) {
  const raw = row?.weeklyCapacity ?? row?.weekly_capacity
  if (isUnassignedRate(row?.name)) {
    if (raw == null || raw === '') return 0
    const value = Number(raw)
    return Number.isFinite(value) && value >= 0 ? value : 0
  }
  return Number(raw) || 40
}

export function withUnassignedRate(rows) {
  const list = Array.isArray(rows) ? rows.map((row) => ({ ...row })) : []
  const index = list.findIndex((row) => isUnassignedRate(row.name))
  if (index >= 0) {
    const row = list[index]
    list[index] = {
      ...row,
      weekly_capacity: row.weekly_capacity == null || row.weekly_capacity === '' ? 0 : row.weekly_capacity,
      show_on_announcements: false,
    }
    return list
  }
  list.push({
    name: UNASSIGNED_RATE_NAME,
    hourly: UNASSIGNED_HOURLY,
    worker_type: 'contractor',
    weekly_capacity: 0,
    birthday: null,
    start_date: null,
    show_on_announcements: false,
    position: list.length,
  })
  return list
}
