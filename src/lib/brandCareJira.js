/**
 * Brand Care Jira project links.
 * Brandastic already opens Jira issues at https://brandastic.atlassian.net/browse/<KEY>.
 * Project pages use the same /browse/<PROJECT_KEY> path. Numeric Brand Care
 * project ids cannot go in /browse/, so those fall back to a JQL search that
 * Jira accepts as project = <id>.
 */

import { jiraKey, matchProfitClient } from './brandCareHours.js'

export const JIRA_SITE = 'https://brandastic.atlassian.net'

export function jiraProjectKey(value) {
  const key = jiraKey(value).toUpperCase()
  if (!/^[A-Z][A-Z0-9]{1,20}$/.test(key)) return ''
  return key
}

export function jiraProjectId(value) {
  const id = jiraKey(value)
  return /^\d+$/.test(id) ? id : ''
}

export function jiraProjectHref(projectId, projectKey) {
  const key = jiraProjectKey(projectKey) || jiraProjectKey(projectId)
  if (key) return `${JIRA_SITE}/browse/${key}`
  const id = jiraProjectId(projectId)
  if (!id) return ''
  return `${JIRA_SITE}/issues/?jql=${encodeURIComponent(`project = ${id}`)}`
}

export function jiraLinkForRosterRow(row, data) {
  const id = jiraKey(row?.jira)
  if (!id) return null
  const matched = data && Array.isArray(data.clients) ? matchProfitClient(row, data.clients) : null
  const projectKey = jiraProjectKey(matched?.jiraKey)
  const href = jiraProjectHref(id, projectKey)
  if (!href) return null
  return {
    id,
    projectKey,
    href,
    keyed: Boolean(projectKey || jiraProjectKey(id)),
  }
}
