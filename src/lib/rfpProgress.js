import { RFP_STATUSES } from './rfps.js'

export const SIGN_OFF_STEPS = [
  // Owner is Melissa. The column stays step1_aimee_download so existing
  // education_rfp_progress rows keep their Step 1 checkmark.
  { key: 'step1_aimee_download', number: 1, owner: 'Melissa', task: 'Download RFP & Files' },
  { key: 'step2_melissa_setup', number: 2, owner: 'Melissa', task: 'Set up RFP from past RFPs' },
  { key: 'step3_erin_review_coi', number: 3, owner: 'Erin', task: 'Review & gather docs (COI, etc.)' },
  { key: 'step4_justin_sign_prep', number: 4, owner: 'Justin', task: 'Sign & prep final docs' },
  { key: 'step5_melissa_approve', number: 5, owner: 'Melissa', task: 'Final review & approve' },
  { key: 'step6_justin_submit', number: 6, owner: 'Justin', task: 'Submits' },
]

const STATUS_TO_DB = {
  New: 'new',
  'In progress': 'in_progress',
  Reviewing: 'reviewing',
  Submitted: 'submitted',
  Won: 'won',
  Lost: 'lost',
  Pass: 'passed',
}

const STATUS_FROM_DB = Object.fromEntries(Object.entries(STATUS_TO_DB).map(([label, value]) => [value, label]))

export function statusToDb(label) {
  return STATUS_TO_DB[label] || 'new'
}

export function statusFromDb(value, fallback = 'New') {
  if (RFP_STATUSES.includes(value)) return value
  return STATUS_FROM_DB[value] || fallback
}

export function emptySignoff() {
  return Object.fromEntries(SIGN_OFF_STEPS.map((step) => [step.key, false]))
}

export function defaultRfpProgress(rfp) {
  return {
    status: rfp?.status || 'New',
    dateSubmitted: null,
    ...emptySignoff(),
  }
}

export function progressFromRow(row, fallbackStatus = 'New') {
  const steps = emptySignoff()
  for (const step of SIGN_OFF_STEPS) {
    steps[step.key] = Boolean(row?.[step.key])
  }
  const date = row?.date_submitted || null
  return {
    status: statusFromDb(row?.status, fallbackStatus),
    dateSubmitted: date ? String(date).slice(0, 10) : null,
    ...steps,
  }
}

export function applyRfpProgress(rfp, progress) {
  const next = progress || defaultRfpProgress(rfp)
  return {
    ...rfp,
    status: next.status,
    dateSubmitted: next.dateSubmitted || null,
    signoff: next,
  }
}

export function mergeRfpProgress(rfps, rows) {
  const byId = new Map()
  for (const row of rows || []) {
    if (row?.rfp_id) byId.set(row.rfp_id, row)
  }
  return rfps.map((rfp) => {
    const row = byId.get(rfp.id)
    const progress = row ? progressFromRow(row, rfp.status) : defaultRfpProgress(rfp)
    return applyRfpProgress(rfp, progress)
  })
}

export function signoffCount(progress) {
  return SIGN_OFF_STEPS.reduce((count, step) => count + (progress?.[step.key] ? 1 : 0), 0)
}

export function applyStepToggle(progress, stepKey, today) {
  const next = { ...progress, [stepKey]: !progress?.[stepKey] }
  if (stepKey === 'step6_justin_submit' && next.step6_justin_submit) {
    next.status = 'Submitted'
    if (!next.dateSubmitted) next.dateSubmitted = today
  }
  return next
}

export function progressToRow(rfpId, progress, userId, now = new Date()) {
  const row = {
    rfp_id: rfpId,
    status: statusToDb(progress?.status),
    date_submitted: progress?.dateSubmitted || null,
    updated_by: userId ?? null,
    updated_at: now.toISOString(),
  }
  for (const step of SIGN_OFF_STEPS) {
    row[step.key] = Boolean(progress?.[step.key])
  }
  return row
}

export async function fetchEducationRfpProgress(client) {
  const { data, error } = await client.from('education_rfp_progress').select('*')
  if (error) {
    const wrapped = new Error(error.message || 'Unable to load education RFP progress')
    wrapped.cause = error
    throw wrapped
  }
  return Array.isArray(data) ? data : []
}

export async function saveEducationRfpProgress(client, rfpId, progress, userId, now = new Date()) {
  const row = progressToRow(rfpId, progress, userId, now)
  const { error } = await client.from('education_rfp_progress').upsert(row, { onConflict: 'rfp_id' })
  if (error) {
    const wrapped = new Error(error.message || 'Unable to save education RFP progress')
    wrapped.cause = error
    throw wrapped
  }
  return row
}
