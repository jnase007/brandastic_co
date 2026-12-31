import { monthLabel } from './leads.js'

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

export function xLeadNotes(lead) {
  const parts = [
    lead.handle,
    lead.location,
    lead.askedFor,
    lead.postUrl || null,
    lead.postDate ? `Post date: ${lead.postDate}` : null,
    lead.fitScore ? `Fit ${lead.fitScore}/5` : null,
    lead.outreachStatus,
    lead.outreachDate ? `Contacted: ${lead.outreachDate}` : null,
    lead.pipelineStage,
    ...(Array.isArray(lead.activity) ? lead.activity.map((entry) => [entry.date, entry.note].filter(Boolean).join(': ')) : []),
  ]
  return parts.filter(Boolean).join(' · ')
}

export function xLeadsToChannelRows(data) {
  const leads = Array.isArray(data?.leads) ? data.leads : []
  return leads.map((lead) => {
    const date = lead.postDate || lead.outreachDate || ''
    return {
      id: `x-${lead.id || lead.handle}`,
      source: 'X',
      first_contact_date: date,
      name: lead.name || '',
      company: lead.business || '',
      notes: xLeadNotes(lead),
      month: monthLabel(date),
      quality: lead.pipelineStage === 'Found' ? 'New lead' : 'Good Lead',
      xLead: true,
    }
  })
}
