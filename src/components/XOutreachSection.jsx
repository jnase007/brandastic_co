import { ExternalLink } from 'lucide-react'
import xOutreachData from '../data/xOutreachLeads.json'
import { displayDate } from '../lib/leads'
import { xOutreachCounts, xPostUrl, xProfileUrl } from '../lib/xOutreach'

const STAGE_COLORS = {
  Found: 'bg-slate-100 text-slate-700',
  Contacted: 'bg-[#cfe8f8] text-[#23637d]',
  Replied: 'bg-[#e9d4fd] text-[#5c2e87]',
  'Call booked': 'bg-[#fee6b8] text-[#92400e]',
  Kickoff: 'bg-[#c7f0d6] text-[#126432]',
  Won: 'bg-[#bbf7d0] text-[#166534]',
}

const FIT_COLORS = {
  5: 'bg-[#b6d7a8] text-[#234d1a]',
  4: 'bg-[#c7f0d6] text-[#126432]',
  3: 'bg-[#fee6b8] text-[#92400e]',
  2: 'bg-[#fddcc4] text-[#883c0c]',
  1: 'bg-[#e5e7eb] text-[#4b5563]',
}

function Blank({ children = '—' }) {
  return <span className="text-muted-foreground">{children}</span>
}

export default function XOutreachSection({ data = xOutreachData }) {
  const leads = Array.isArray(data?.leads) ? data.leads : []
  const counts = xOutreachCounts(leads)
  const title = data?.experiment?.title || 'X Outreach: Channel Experiment'
  const goal = data?.experiment?.goal || ''
  const stages = Array.isArray(data?.pipelineStages) && data.pipelineStages.length
    ? data.pipelineStages
    : ['Found', 'Contacted', 'Replied', 'Call booked', 'Kickoff', 'Won']

  const summary = [
    { label: 'Leads found', value: counts.found, className: 'bg-[#cfe8f8] dark:bg-sky-950/80 dark:text-sky-50' },
    { label: 'Contacted', value: counts.contacted, className: 'bg-[#b6d7a8] dark:bg-green-950/80 dark:text-green-50' },
    { label: 'Replies', value: counts.replies, className: 'bg-[#e9d4fd] dark:bg-purple-950/80 dark:text-purple-50' },
    { label: 'Meetings booked', value: counts.meetings, className: 'bg-[#fee6b8] dark:bg-amber-950/80 dark:text-amber-50' },
  ]

  return (
    <section className="mt-8 border-t border-slate-200 pt-6" data-testid="x-outreach-section" aria-labelledby="x-outreach-heading">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Channel experiment</p>
      <h2 id="x-outreach-heading" className="mt-1 text-2xl font-semibold">{title}</h2>
      {goal ? <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{goal}</p> : null}
      <p className="mt-2 text-xs text-muted-foreground">
        Pipeline stages: {stages.join(' → ')}. Add or update leads in <span className="font-medium text-foreground">src/data/xOutreachLeads.json</span>.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((card) => (
          <div key={card.label} className={`rounded-xl px-4 py-3 ${card.className}`}>
            <div className="text-xs font-medium uppercase tracking-wide opacity-70">{card.label}</div>
            <div className="text-2xl font-bold" data-testid={`x-outreach-count-${card.label.toLowerCase().replace(/\s+/g, '-')}`}>{card.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-auto rounded-xl border border-slate-300 bg-white shadow-sm">
        <table className="min-w-[1480px] w-full border-collapse text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-white">
            <tr>
              <th className="whitespace-nowrap border border-slate-300 bg-emerald-600 px-3 py-3 font-medium">Name</th>
              <th className="whitespace-nowrap border border-slate-300 bg-sky-600 px-3 py-3 font-medium">X handle</th>
              <th className="whitespace-nowrap border border-slate-300 bg-teal-600 px-3 py-3 font-medium">Business</th>
              <th className="whitespace-nowrap border border-slate-300 bg-cyan-700 px-3 py-3 font-medium">Location</th>
              <th className="whitespace-nowrap border border-slate-300 bg-blue-600 px-3 py-3 font-medium">X post</th>
              <th className="whitespace-nowrap border border-slate-300 bg-slate-700 px-3 py-3 font-medium">Post date</th>
              <th className="whitespace-nowrap border border-slate-300 bg-violet-600 px-3 py-3 font-medium">What they asked for</th>
              <th className="whitespace-nowrap border border-slate-300 bg-orange-500 px-3 py-3 font-medium">Fit score (1–5)</th>
              <th className="whitespace-nowrap border border-slate-300 bg-amber-500 px-3 py-3 font-medium">Outreach status</th>
              <th className="whitespace-nowrap border border-slate-300 bg-slate-600 px-3 py-3 font-medium">Outreach date</th>
              <th className="whitespace-nowrap border border-slate-300 bg-indigo-600 px-3 py-3 font-medium">Pipeline stage</th>
              <th className="whitespace-nowrap border border-slate-300 bg-fuchsia-600 px-3 py-3 font-medium">Activity and notes</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr>
                <td colSpan={12} className="border border-slate-300 px-3 py-10 text-muted-foreground">No X outreach leads yet. Add them in the data file.</td>
              </tr>
            ) : leads.map((lead) => {
              const profile = xProfileUrl(lead.handle)
              const post = xPostUrl(lead.postUrl)
              const cell = 'border border-slate-300 px-3 py-2 align-top'
              const activity = Array.isArray(lead.activity) ? lead.activity : []
              return (
                <tr key={lead.id || lead.handle || lead.name}>
                  <td className={`${cell} bg-emerald-50 font-medium dark:bg-emerald-950/40`}>{lead.name || <Blank />}</td>
                  <td className={`${cell} whitespace-nowrap bg-sky-50 dark:bg-sky-950/45`}>
                    {profile ? (
                      <a className="inline-flex items-center gap-1 text-[#1644ED] hover:underline" href={profile} target="_blank" rel="noreferrer">
                        {lead.handle}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : <Blank />}
                  </td>
                  <td className={`${cell} bg-teal-50 dark:bg-teal-950/40`}>{lead.business || <Blank />}</td>
                  <td className={`${cell} whitespace-nowrap bg-cyan-50 dark:bg-cyan-950/40`}>{lead.location || <Blank />}</td>
                  <td className={`${cell} whitespace-nowrap bg-blue-50 dark:bg-blue-950/40`}>
                    {post ? (
                      <a className="inline-flex items-center gap-1 text-[#1644ED] hover:underline" href={post} target="_blank" rel="noreferrer">
                        Open post
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : <Blank>Link unknown</Blank>}
                  </td>
                  <td className={`${cell} whitespace-nowrap bg-slate-50 dark:bg-slate-900`}>{lead.postDate ? displayDate(lead.postDate) : <Blank />}</td>
                  <td className={`${cell} max-w-[240px] bg-violet-50 dark:bg-violet-950/40`}>{lead.askedFor || <Blank />}</td>
                  <td className={`${cell} bg-orange-50 dark:bg-orange-950/40`}>
                    {lead.fitScore ? (
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${FIT_COLORS[lead.fitScore] || 'bg-muted text-foreground'}`}>
                        {lead.fitScore} / 5
                      </span>
                    ) : <Blank />}
                  </td>
                  <td className={`${cell} max-w-[220px] bg-amber-50 dark:bg-amber-950/40`}>{lead.outreachStatus || <Blank />}</td>
                  <td className={`${cell} whitespace-nowrap bg-slate-50 dark:bg-slate-900`}>{lead.outreachDate ? displayDate(lead.outreachDate) : <Blank />}</td>
                  <td className={`${cell} whitespace-nowrap bg-indigo-50 dark:bg-indigo-950/45`}>
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STAGE_COLORS[lead.pipelineStage] || 'bg-muted text-foreground'}`}>
                      {lead.pipelineStage || 'Found'}
                    </span>
                  </td>
                  <td className={`${cell} min-w-[220px] bg-fuchsia-50 dark:bg-fuchsia-950/40`}>
                    {activity.length ? (
                      <ul className="space-y-1">
                        {activity.map((entry, index) => (
                          <li key={`${lead.id}-activity-${index}`}>
                            <span className="font-medium">{entry.date ? displayDate(entry.date) : 'Undated'}</span>
                            {': '}
                            {entry.note || '—'}
                          </li>
                        ))}
                      </ul>
                    ) : <Blank>No notes yet</Blank>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
