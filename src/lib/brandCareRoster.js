import { BRAND_CARE_SEED } from './brandCareSeed.js'

export const BRAND_CARE_STORAGE_KEY = 'brandastic-brand-care-roster'

const UI_FIELDS = [
  ['client', 'client'],
  ['services', 'services'],
  ['hours', 'hours'],
  ['marketingManager', 'marketing_manager'],
  ['accountSpecialist', 'account_specialist'],
  ['coordinator', 'coordinator'],
  ['paidMedia', 'paid_media'],
  ['seo', 'seo'],
  ['design', 'design'],
  ['monday', 'monday'],
  ['jira', 'jira'],
  ['allocated', 'allocated'],
  ['rate', 'rate'],
  ['renewal', 'renewal'],
]

function hasViteEnv() {
  return typeof import.meta.env !== 'undefined' && import.meta.env != null
}

export function isSupabaseConfigured() {
  if (!hasViteEnv()) return false
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

function isDevBuild() {
  if (!hasViteEnv()) return false
  return Boolean(import.meta.env.DEV)
}

export function isOfflineRosterMode() {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('e2e') === 'offline'
}

export function hasBrandCareE2EHandler() {
  return typeof window !== 'undefined' && typeof window.__BRAND_CARE_E2E_HANDLER__?.load === 'function'
}

export function forgetStaleRosterStorage() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(BRAND_CARE_STORAGE_KEY)
  } catch {
    /* private mode and blocked storage should not blank the page */
  }
}

export function errorMessage(error, fallback) {
  if (!error) return fallback
  if (typeof error === 'string' && error.trim()) return error
  if (typeof error.message === 'string' && error.message.trim()) return error.message
  return fallback
}

function text(value) {
  return value == null ? '' : String(value)
}

const RENEWAL_SOON_DAYS = 60

/** MTM and later dates stay neutral. Past dates and the next 60 days get a status tone. */
export function renewalTone(value, now = new Date()) {
  const raw = text(value).trim()
  if (!raw || /^mtm$/i.test(raw)) return 'neutral'
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!match) return 'neutral'
  const month = Number(match[1])
  const day = Number(match[2])
  const year = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'neutral'
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffDays = Math.round((date.getTime() - today.getTime()) / 86400000)
  if (diffDays < 0) return 'past'
  if (diffDays <= RENEWAL_SOON_DAYS) return 'soon'
  return 'neutral'
}

export function rowFromDb(row) {
  return {
    id: row.id,
    sortOrder: row.sort_order ?? 0,
    client: text(row.client),
    services: text(row.services),
    hours: text(row.hours),
    marketingManager: text(row.marketing_manager),
    accountSpecialist: text(row.account_specialist),
    coordinator: text(row.coordinator),
    paidMedia: text(row.paid_media),
    seo: text(row.seo),
    design: text(row.design),
    monday: text(row.monday),
    jira: text(row.jira),
    allocated: text(row.allocated),
    rate: text(row.rate),
    renewal: text(row.renewal),
  }
}

export function uiPatchToDb(patch) {
  const db = {}
  if (!patch || typeof patch !== 'object') return db
  for (const [uiKey, dbKey] of UI_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(patch, uiKey)) db[dbKey] = text(patch[uiKey])
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'sortOrder')) {
    const order = Number(patch.sortOrder)
    db.sort_order = Number.isFinite(order) ? order : 0
  }
  return db
}

export function seedRosterRows() {
  return BRAND_CARE_SEED.map((row, index) => ({
    id: `seed-${index}`,
    sortOrder: index,
    client: text(row.client),
    services: text(row.services),
    hours: text(row.hours),
    marketingManager: text(row.marketingManager),
    accountSpecialist: text(row.accountSpecialist),
    coordinator: text(row.coordinator),
    paidMedia: text(row.paidMedia),
    seo: text(row.seo),
    design: text(row.design),
    monday: text(row.monday),
    jira: text(row.jira),
    allocated: text(row.allocated),
    rate: text(row.rate),
    renewal: text(row.renewal),
  }))
}

export function blankRosterRow(sortOrder) {
  return {
    sortOrder,
    client: '',
    services: '',
    hours: '',
    marketingManager: '',
    accountSpecialist: '',
    coordinator: '',
    paidMedia: '',
    seo: '',
    design: '',
    monday: '',
    jira: '',
    allocated: '',
    rate: '',
    renewal: '',
  }
}

export function sortOrderForNewClient(rows) {
  if (!rows?.length) return 0
  const values = rows.map((row) => {
    const order = Number(row.sortOrder)
    return Number.isFinite(order) ? order : 0
  })
  return Math.min(...values) - 1
}

export function applyPatch(rows, id, patch) {
  return rows.map((row) => (row.id === id ? { ...row, ...patch } : row))
}

export function rollbackPatch(rows, id, patch, previous) {
  return rows.map((row) => {
    if (row.id !== id || !previous) return row
    const next = { ...row }
    for (const key of Object.keys(patch || {})) {
      if (row[key] === patch[key] && Object.prototype.hasOwnProperty.call(previous, key)) {
        next[key] = previous[key]
      }
    }
    return next
  })
}

export function moveRow(rows, fromIndex, toIndex) {
  const next = [...rows]
  const from = Number(fromIndex)
  const to = Number(toIndex)
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) {
    return next.map((row, index) => ({ ...row, sortOrder: index }))
  }
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next.map((row, index) => ({ ...row, sortOrder: index }))
}

export function insertRowAt(rows, row, index) {
  if (!row || rows.some((item) => item.id === row.id)) return rows
  const next = [...rows]
  const at = Math.max(0, Math.min(Number(index) || 0, next.length))
  next.splice(at, 0, row)
  return next
}

export async function fetchBrandCareRoster(client) {
  const { data, error } = await client
    .from('brand_care_roster')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message || 'Could not load Brand Care')
  return (data || []).map(rowFromDb)
}

export async function updateBrandCareRow(client, id, patch, userId) {
  const dbPatch = uiPatchToDb(patch)
  const { error } = await client
    .from('brand_care_roster')
    .update({
      ...dbPatch,
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not save that edit')
}

export async function insertBrandCareRow(client, row, userId) {
  const payload = {
    ...uiPatchToDb(row),
    updated_by: userId ?? null,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await client
    .from('brand_care_roster')
    .insert(payload)
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message || 'Could not add that client')
  return rowFromDb(data)
}

export async function deleteBrandCareRow(client, id) {
  const { error } = await client
    .from('brand_care_roster')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not remove that client')
}

export async function reorderBrandCareRows(client, rows, userId) {
  const updatedAt = new Date().toISOString()
  const results = await Promise.all(rows.map((row, index) => (
    client
      .from('brand_care_roster')
      .update({
        sort_order: index,
        updated_by: userId ?? null,
        updated_at: updatedAt,
      })
      .eq('id', row.id)
  )))
  const failed = results.find((result) => result?.error)
  if (failed) throw new Error(failed.error.message || 'Could not save the new order')
}

export function createSupabaseRosterApi(client, getUserId = () => null) {
  const userId = () => getUserId() ?? null
  return {
    load: () => fetchBrandCareRoster(client),
    update: (id, patch) => updateBrandCareRow(client, id, patch, userId()),
    insert: (row) => insertBrandCareRow(client, row, userId()),
    remove: (id) => deleteBrandCareRow(client, id),
    reorder: (rows) => reorderBrandCareRows(client, rows, userId()),
  }
}

export function brandCareApiForPage({ preview = false, client, getUserId } = {}) {
  if (isOfflineRosterMode()) return { mode: 'seed', api: null }
  if (preview && isDevBuild() && hasBrandCareE2EHandler()) {
    return { mode: 'remote', api: window.__BRAND_CARE_E2E_HANDLER__ }
  }
  if (!isSupabaseConfigured() || !client) return { mode: 'seed', api: null }
  if (preview) return { mode: 'seed', api: null }
  return { mode: 'remote', api: createSupabaseRosterApi(client, getUserId) }
}
