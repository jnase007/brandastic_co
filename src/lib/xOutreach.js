export const X_OUTREACH_STAGES = ['Found', 'Contacted', 'Replied', 'Call booked', 'Kickoff', 'Won']

const STAGE_RANK = Object.fromEntries(X_OUTREACH_STAGES.map((stage, index) => [stage, index]))

export function stageRank(stage) {
  return STAGE_RANK[stage] ?? 0
}

export function reachedStage(lead, stage) {
  return stageRank(lead?.pipelineStage) >= stageRank(stage)
}

export function xOutreachCounts(leads = []) {
  return {
    found: leads.length,
    contacted: leads.filter((lead) => reachedStage(lead, 'Contacted')).length,
    replies: leads.filter((lead) => reachedStage(lead, 'Replied')).length,
    meetings: leads.filter((lead) => reachedStage(lead, 'Call booked')).length,
  }
}

export function xProfileUrl(handle) {
  const clean = String(handle || '').trim().replace(/^@/, '')
  if (!clean) return ''
  return `https://x.com/${clean}`
}

export function xPostUrl(url) {
  const text = String(url || '').trim()
  if (!/^https?:\/\/(x|twitter)\.com\//i.test(text)) return ''
  return text
}
