import { SELLING_TO_AI_SEED, TEAM_WORKFLOW_PLACEHOLDER, TEAM_WORKFLOW_SEED, TEAM_WORKFLOW_STARTER } from './teamWorkflowsSeed.js'

export const TEAM_WORKFLOWS_PATH = '/team/workflows'

export const AUTOMATION_READINESS = ['Ready now', 'Needs setup', 'Keep human', 'In progress']

export const WORKFLOW_STATUSES = ['Not started', 'In progress', 'Automated', 'Keep as-is', TEAM_WORKFLOW_PLACEHOLDER, TEAM_WORKFLOW_STARTER]

export const MEMBER_GROUPS = [
  { key: 'employee', label: 'Employees' },
  { key: 'contractor', label: 'Contractors' },
]

const MEMBER_FIELDS = [
  ['name', 'name'],
  ['email', 'email'],
  ['roleTitle', 'role_title'],
  ['notes', 'notes'],
  ['memberGroup', 'member_group'],
]

const WORKFLOW_FIELDS = [
  ['workflow', 'workflow'],
  ['frequency', 'frequency'],
  ['toolsUsed', 'tools_used'],
  ['hoursPerMonth', 'hours_per_month'],
  ['aiAgentPlan', 'ai_agent_plan'],
  ['automationReadiness', 'automation_readiness'],
  ['status', 'status'],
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

export function isOfflineWorkflowMode() {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('e2e') === 'offline'
}

export function hasTeamWorkflowsE2EHandler() {
  return typeof window !== 'undefined' && typeof window.__TEAM_WORKFLOWS_E2E_HANDLER__?.load === 'function'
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

export function memberFromDb(row) {
  const workflows = Array.isArray(row.team_workflows) ? row.team_workflows : []
  return {
    id: row.id,
    sortOrder: row.sort_order ?? 0,
    name: text(row.name),
    email: text(row.email),
    roleTitle: text(row.role_title),
    notes: text(row.notes),
    memberGroup: text(row.member_group) === 'contractor' ? 'contractor' : 'employee',
    workflows: workflows
      .map(workflowFromDb)
      .sort((a, b) => a.sortOrder - b.sortOrder || String(a.id).localeCompare(String(b.id))),
  }
}

export function workflowFromDb(row) {
  return {
    id: row.id,
    memberId: row.member_id,
    sortOrder: row.sort_order ?? 0,
    workflow: text(row.workflow),
    frequency: text(row.frequency),
    toolsUsed: text(row.tools_used),
    hoursPerMonth: text(row.hours_per_month),
    aiAgentPlan: text(row.ai_agent_plan),
    automationReadiness: text(row.automation_readiness),
    status: text(row.status),
    isPlaceholder: Boolean(row.is_placeholder),
    isStarter: Boolean(row.is_starter),
  }
}

export function memberPatchToDb(patch) {
  const db = {}
  if (!patch || typeof patch !== 'object') return db
  for (const [uiKey, dbKey] of MEMBER_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(patch, uiKey)) db[dbKey] = text(patch[uiKey])
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'sortOrder')) {
    const order = Number(patch.sortOrder)
    db.sort_order = Number.isFinite(order) ? order : 0
  }
  return db
}

export function workflowPatchToDb(patch) {
  const db = {}
  if (!patch || typeof patch !== 'object') return db
  for (const [uiKey, dbKey] of WORKFLOW_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(patch, uiKey)) db[dbKey] = text(patch[uiKey])
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'sortOrder')) {
    const order = Number(patch.sortOrder)
    db.sort_order = Number.isFinite(order) ? order : 0
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'isPlaceholder')) {
    db.is_placeholder = Boolean(patch.isPlaceholder)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'isStarter')) {
    db.is_starter = Boolean(patch.isStarter)
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'memberId')) {
    db.member_id = patch.memberId
  }
  return db
}

export function seedTeamWorkflows() {
  return TEAM_WORKFLOW_SEED.map((member, memberIndex) => ({
    id: `seed-member-${memberIndex}`,
    sortOrder: memberIndex,
    name: member.name,
    email: member.email,
    roleTitle: member.roleTitle,
    notes: member.notes,
    memberGroup: member.memberGroup === 'contractor' ? 'contractor' : 'employee',
    workflows: member.workflows.map((workflow, workflowIndex) => ({
      id: `seed-workflow-${memberIndex}-${workflowIndex}`,
      memberId: `seed-member-${memberIndex}`,
      sortOrder: workflowIndex,
      workflow: workflow.workflow,
      frequency: workflow.frequency,
      toolsUsed: workflow.toolsUsed,
      hoursPerMonth: workflow.hoursPerMonth,
      aiAgentPlan: workflow.aiAgentPlan,
      automationReadiness: workflow.automationReadiness,
      status: workflow.status,
      isPlaceholder: Boolean(workflow.isPlaceholder),
      isStarter: Boolean(workflow.isStarter),
    })),
  }))
}

export function blankMember(sortOrder, memberGroup = 'employee') {
  return {
    sortOrder,
    name: 'New person',
    email: '',
    roleTitle: '',
    notes: '',
    memberGroup: memberGroup === 'contractor' ? 'contractor' : 'employee',
    workflows: [],
  }
}

export function blankWorkflow(memberId, sortOrder) {
  return {
    memberId,
    sortOrder,
    workflow: '',
    frequency: '',
    toolsUsed: '',
    hoursPerMonth: '',
    aiAgentPlan: '',
    automationReadiness: 'Needs setup',
    status: 'Not started',
    isPlaceholder: false,
    isStarter: false,
  }
}

export function membersInGroup(members, group) {
  return (members || []).filter((member) => (member.memberGroup === 'contractor' ? 'contractor' : 'employee') === group)
}

export function nextSortOrder(items) {
  if (!items?.length) return 0
  const values = items.map((item) => {
    const order = Number(item.sortOrder)
    return Number.isFinite(order) ? order : 0
  })
  return Math.max(...values) + 1
}

export function applyMemberPatch(members, id, patch) {
  return members.map((member) => (member.id === id ? { ...member, ...patch } : member))
}

export function applyWorkflowPatch(members, workflowId, patch) {
  return members.map((member) => ({
    ...member,
    workflows: member.workflows.map((workflow) => (
      workflow.id === workflowId ? { ...workflow, ...patch } : workflow
    )),
  }))
}

export function insertWorkflow(members, memberId, workflow) {
  return members.map((member) => (
    member.id === memberId
      ? { ...member, workflows: [...member.workflows, workflow] }
      : member
  ))
}

export function removeWorkflow(members, workflowId) {
  return members.map((member) => ({
    ...member,
    workflows: member.workflows.filter((workflow) => workflow.id !== workflowId),
  }))
}

export function allWorkflows(members) {
  return (members || []).flatMap((member) => member.workflows || [])
}

export function readinessCounts(members) {
  const counts = {
    total: 0,
    readyNow: 0,
    needsSetup: 0,
    keepHuman: 0,
    inProgress: 0,
    unset: 0,
    placeholder: 0,
  }
  for (const workflow of allWorkflows(members)) {
    counts.total += 1
    if (workflow.isPlaceholder) counts.placeholder += 1
    if (workflow.automationReadiness === 'Ready now') counts.readyNow += 1
    else if (workflow.automationReadiness === 'Needs setup') counts.needsSetup += 1
    else if (workflow.automationReadiness === 'Keep human') counts.keepHuman += 1
    else if (workflow.automationReadiness === 'In progress') counts.inProgress = (counts.inProgress || 0) + 1
    else counts.unset += 1
  }
  return counts
}

export function hoursLabel(value) {
  const raw = text(value).trim()
  return raw || 'Blank until known'
}

export function seedContainsPayData(seed = TEAM_WORKFLOW_SEED) {
  const blob = JSON.stringify(seed).toLowerCase()
  return /\b(salary|hourly rate|pay rate|compensation|wage)\b/.test(blob)
}

export function seedSellingToAi() {
  return SELLING_TO_AI_SEED.map((row, index) => ({
    id: `seed-ai-${index}`,
    sortOrder: index,
    title: row.title,
    owner: row.owner,
    aiAgentPlan: row.aiAgentPlan,
    readiness: row.readiness,
  }))
}

export function workstreamFromDb(row) {
  return {
    id: row.id,
    sortOrder: row.sort_order ?? 0,
    title: text(row.title),
    owner: text(row.owner),
    aiAgentPlan: text(row.ai_agent_plan),
    readiness: text(row.readiness),
  }
}

export async function fetchSellingToAi(client) {
  const { data, error } = await client
    .from('team_ai_workstreams')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw new Error(error.message || 'Could not load Selling to AI agents')
  return (data || []).map(workstreamFromDb)
}

export async function updateSellingToAi(client, id, patch, userId) {
  const db = {}
  if (Object.prototype.hasOwnProperty.call(patch, 'title')) db.title = text(patch.title)
  if (Object.prototype.hasOwnProperty.call(patch, 'owner')) db.owner = text(patch.owner)
  if (Object.prototype.hasOwnProperty.call(patch, 'aiAgentPlan')) db.ai_agent_plan = text(patch.aiAgentPlan)
  if (Object.prototype.hasOwnProperty.call(patch, 'readiness')) db.readiness = text(patch.readiness)
  const { error } = await client
    .from('team_ai_workstreams')
    .update({
      ...db,
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not save that workstream')
}

export async function fetchTeamWorkflows(client) {
  const { data, error } = await client
    .from('team_members')
    .select('*, team_workflows(*)')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message || 'Could not load Team Workflows')
  return (data || []).map(memberFromDb)
}

export async function updateTeamMember(client, id, patch, userId) {
  const dbPatch = memberPatchToDb(patch)
  const { error } = await client
    .from('team_members')
    .update({
      ...dbPatch,
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not save that person')
}

export async function insertTeamMember(client, member, userId) {
  const payload = {
    ...memberPatchToDb(member),
    updated_by: userId ?? null,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await client
    .from('team_members')
    .insert(payload)
    .select('*, team_workflows(*)')
    .single()
  if (error || !data) throw new Error(error?.message || 'Could not add that person')
  return memberFromDb(data)
}

export async function updateTeamWorkflow(client, id, patch, userId) {
  const dbPatch = workflowPatchToDb(patch)
  const { error } = await client
    .from('team_workflows')
    .update({
      ...dbPatch,
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not save that workflow')
}

export async function insertTeamWorkflow(client, workflow, userId) {
  const payload = {
    ...workflowPatchToDb(workflow),
    updated_by: userId ?? null,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await client
    .from('team_workflows')
    .insert(payload)
    .select('*')
    .single()
  if (error || !data) throw new Error(error?.message || 'Could not add that workflow')
  return workflowFromDb(data)
}

export async function deleteTeamWorkflow(client, id) {
  const { error } = await client
    .from('team_workflows')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message || 'Could not remove that workflow')
}

export function createSupabaseWorkflowApi(client, getUserId = () => null) {
  const userId = () => getUserId() ?? null
  return {
    load: () => fetchTeamWorkflows(client),
    loadAi: () => fetchSellingToAi(client),
    updateAi: (id, patch) => updateSellingToAi(client, id, patch, userId()),
    updateMember: (id, patch) => updateTeamMember(client, id, patch, userId()),
    insertMember: (member) => insertTeamMember(client, member, userId()),
    updateWorkflow: (id, patch) => updateTeamWorkflow(client, id, patch, userId()),
    insertWorkflow: (workflow) => insertTeamWorkflow(client, workflow, userId()),
    removeWorkflow: (id) => deleteTeamWorkflow(client, id),
  }
}

export function teamWorkflowsApiForPage({ preview = false, client, getUserId } = {}) {
  if (isOfflineWorkflowMode()) return { mode: 'seed', api: null }
  if (preview && isDevBuild() && hasTeamWorkflowsE2EHandler()) {
    return { mode: 'remote', api: window.__TEAM_WORKFLOWS_E2E_HANDLER__ }
  }
  if (!isSupabaseConfigured() || !client) return { mode: 'seed', api: null }
  if (preview) return { mode: 'seed', api: null }
  return { mode: 'remote', api: createSupabaseWorkflowApi(client, getUserId) }
}
