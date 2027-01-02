import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calculator, ClipboardList } from 'lucide-react'
import { educationRfps } from '../data/educationRfps'
import { nonEducationMarketingRfps } from '../data/nonEducationMarketingRfps'
import { supabase } from '../lib/supabase'
import { cn } from '../lib/utils'
import { fetchEducationRfpProgress, mergeRfpProgress } from '../lib/rfpProgress'
import { daysLeftLabel, formatRfpDate, workTypeLabel } from '../lib/rfps'
import {
  ASSUMPTION_FIELDS,
  DEFAULT_ASSUMPTIONS,
  TAM_BLUE,
  TAM_SKY,
  buildTamModel,
  capacityOutputs,
  formatMoney,
  loadAssumptions,
  saveAssumptions,
} from '../lib/tam'

const trackedRfps = [...educationRfps, ...nonEducationMarketingRfps]

const TIER_STYLE = {
  A: 'bg-[#0644ED] text-white',
  B: 'bg-[#40B4E5] text-slate-950',
  C: 'bg-slate-200 text-slate-800',
}

const PROCESS_STEPS = [
  { number: 1, owner: 'Aimee', task: 'Downloads RFPs and files', note: 'Team workflow. The /rfps tracker currently labels Step 1 owner as Melissa; the saved column is still step1_aimee_download.' },
  { number: 2, owner: 'Melissa', task: 'Sets up the response from past RFPs' },
  { number: 3, owner: 'Erin', task: 'Reviews and gets insurance certificates and other docs' },
  { number: 4, owner: 'Justin', task: 'Signs and preps final docs' },
  { number: 5, owner: 'Melissa', task: 'Final review and approve' },
  { number: 6, owner: 'Justin', task: 'Submits' },
]

const PLAYBOOK = [
  {
    role: 'Melissa',
    title: '5-minute go / no-go',
    body: 'Score WordPress, ~$100K/yr fees, past-performance match, incumbent, and time to respond. A and B proceed. C gets a documented no-bid.',
  },
  {
    role: 'Melissa',
    title: 'Questions in early',
    body: 'On every RFP we pursue, submit buyer questions before the cutoff so the response is written against answers, not guesses.',
  },
  {
    role: 'Aimee + Melissa',
    title: 'Library + AI first draft in 24h',
    body: 'Pull case studies, B&W headshot bios, insurance, W-9, references, and pricing at $175/hr marketing and $200/hr web. AI drafts within 24 hours, then a person polishes.',
  },
  {
    role: 'Justin',
    title: 'Outcome-first proposal + sign-off',
    body: 'Lead with their goal, the plan, proof from a similar client, and simple pricing. Justin signs off before submit.',
  },
  {
    role: 'Melissa + Justin',
    title: 'Follow-up and interview prep',
    body: 'After submission, confirm receipt, ask about interview timing, and prep the same proof points used in the proposal.',
  },
  {
    role: 'Melissa',
    title: 'Debrief every loss',
    body: 'Request the scoring sheet on every loss and log Won or Lost so the funnel can show a real win rate.',
  },
  {
    role: 'Justin',
    title: 'Weekly funnel review',
    body: 'Once a week, review Found → Fit → Go → Submitted → Interview → Won, and pick the bids for the next seven days.',
  },
]

function StatCard({ label, value, note, testId }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid={testId}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-950">{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-600">{note}</p>
    </article>
  )
}

function AssumptionInput({ field, value, onChange }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-semibold text-slate-700">
        {field.label}: {field.suffix === '$' ? formatMoney(value) : `${value}${field.suffix}`} (edit)
      </span>
      <input
        type="number"
        min="0"
        step={field.key.includes('Rate') || field.key.includes('Pct') ? '1' : '1'}
        value={value}
        aria-label={`${field.label} (edit)`}
        data-testid={`tam-assumption-${field.key}`}
        onChange={(event) => onChange(field.key, event.target.value)}
        className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none hover:border-[#0644ED] focus-visible:border-[#0644ED] focus-visible:ring-2 focus-visible:ring-[#40B4E5]"
      />
      <span className="text-[11px] text-slate-500">{field.hint}</span>
    </label>
  )
}

export default function Tam() {
  const [now] = useState(() => new Date())
  const [progressRows, setProgressRows] = useState([])
  const [progressState, setProgressState] = useState('loading')
  const [assumptions, setAssumptions] = useState(() => loadAssumptions())

  useEffect(() => {
    const previous = document.title
    document.title = 'How we win RFPs'
    let robots = document.querySelector('meta[name="robots"]')
    const created = !robots
    if (!robots) {
      robots = document.createElement('meta')
      robots.setAttribute('name', 'robots')
      document.head.appendChild(robots)
    }
    const prior = robots.getAttribute('content')
    robots.setAttribute('content', 'noindex, nofollow, noarchive')
    return () => {
      document.title = previous
      if (created) robots.remove()
      else if (prior == null) robots.removeAttribute('content')
      else robots.setAttribute('content', prior)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const rows = await fetchEducationRfpProgress(supabase)
        if (cancelled) return
        setProgressRows(rows)
        setProgressState('live')
      } catch (error) {
        console.warn('RFP progress unavailable, using catalog defaults.', error?.message || error)
        if (!cancelled) setProgressState('catalog')
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const merged = useMemo(() => mergeRfpProgress(trackedRfps, progressRows), [progressRows])
  const model = useMemo(() => buildTamModel(merged, now, assumptions), [merged, now, assumptions])
  const capacity = useMemo(() => capacityOutputs(assumptions), [assumptions])

  const updateAssumption = (key, raw) => {
    const next = { ...assumptions, [key]: raw === '' ? 0 : Number(raw) }
    setAssumptions(next)
    saveAssumptions(next)
  }

  const maxStage = Math.max(...model.stages.map((stage) => (stage.tracked ? stage.count : stage.assumedCount || 0)), 1)

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto max-w-[1400px] space-y-8 p-4 sm:p-6 lg:p-8">
        <section aria-labelledby="tam-convert-title" data-testid="tam-convert-section" className="rounded-3xl border border-[#0644ED]/15 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0644ED]">Conversion, not more leads</p>
          <h2 id="tam-convert-title" className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">It is not a lack of RFPs. It is how we convert them.</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Justin Nassie, President and Founder. The tracker already holds {model.counts.found} RFPs.
            {model.counts.confirmedFit} are a confirmed fit, {model.counts.pursued} have a go decision, {model.counts.submitted} are submitted, and {model.counts.won} are won.
            Issued dates are recorded on {model.window.issuedKnown} of {model.counts.found}, so arrivals per day stay an assumption below.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard testId="tam-convert-found" label="RFPs on the tracker" value={model.counts.found} note={`${model.counts.open} open · ${model.counts.closed} past due`} />
            <StatCard testId="tam-convert-fit" label="Confirmed fit" value={model.counts.confirmedFit} note={`${model.counts.possibleFit} possible fits still need a WordPress or fee check`} />
            <StatCard testId="tam-convert-pursued" label="Pursued" value={model.counts.pursued} note="Reviewing, In progress, Submitted, Won, or Lost" />
            <StatCard testId="tam-convert-submitted" label="Submitted" value={model.counts.submitted} note="Submitted status or a saved submitted date" />
            <StatCard testId="tam-convert-won" label="Won" value={model.counts.won} note={`${model.counts.lost} losses recorded`} />
          </div>
        </section>

        <header className="overflow-hidden rounded-3xl bg-[#0644ED] px-5 py-6 text-white shadow-sm sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#40B4E5]">Brandastic · RFP conversion</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">How we win here</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/90 sm:text-base">
            This page is about conversion: turning the daily RFP flood into a go / no-go, a bid, and a recorded outcome.
            Counts come from the RFP tracker catalog plus live Supabase progress. Missing metrics stay editable assumptions.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/rfps"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[#0644ED] hover:bg-[#e8f6fc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40B4E5]"
            >
              Open RFP tracker <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="inline-flex h-10 items-center rounded-full bg-white/10 px-4 text-xs font-semibold text-white">
              {progressState === 'live' ? 'Live Supabase progress loaded' : progressState === 'loading' ? 'Loading live progress…' : 'Catalog statuses — live progress unavailable'}
            </span>
          </div>
        </header>

        <section aria-labelledby="tam-hero-title" className="space-y-3">
          <h2 id="tam-hero-title" className="text-lg font-semibold">Today’s conversion snapshot</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              testId="tam-stat-found"
              label="RFPs on the tracker"
              value={model.counts.found}
              note={`${model.counts.open} still open · ${model.counts.closed} past due. Issued date is recorded on ${model.window.issuedKnown} of ${model.counts.found}, so a true daily arrival rate is not in the data.`}
            />
            <StatCard
              testId="tam-stat-due"
              label="Open RFPs due in 7 days"
              value={model.counts.due7}
              note={`${model.counts.due14} open RFPs are due in the next 14 days. This is deadline load.`}
            />
            <StatCard
              testId="tam-stat-fit"
              label="Confirmed fit"
              value={model.counts.confirmedFit}
              note={`${model.counts.possibleFit} more are possible fits (CMS open, or unconfirmed ~$100K/yr). Website RFPs must be WordPress; marketing needs confirmed ~$100K/yr agency fees.`}
            />
            <StatCard
              testId="tam-stat-pursued"
              label="Pursued"
              value={model.counts.pursued}
              note="Reviewing, In progress, Submitted, Won, or Lost after merging Supabase progress."
            />
            <StatCard
              testId="tam-stat-submitted"
              label="Submitted"
              value={model.counts.submitted}
              note={model.submitted.length
                ? `${model.submitted.map((rfp) => rfp.shortName).join(', ')} ${model.submitted.length === 1 ? 'has' : 'have'} a submitted status or date.`
                : 'No submitted RFPs recorded.'}
            />
            <StatCard
              testId="tam-stat-won"
              label="Won"
              value={model.counts.won}
              note={`${model.counts.lost} losses recorded. Win rate is not tracked yet — use the assumed win rate below.`}
            />
          </div>
          <p className="text-xs text-slate-600">
            Mix on the tracker: {model.mix.marketing} marketing · {model.mix.websites} website · {model.mix.both} both.
            Website platforms: {model.mix.wordpressRequired} WordPress required · {model.mix.cmsOpen} CMS of our choice · {model.mix.platformUnknown} unknown.
            Sectors: {model.mix.education} education · {model.mix.nonEducation} non-education.
          </p>
        </section>

        <section aria-labelledby="tam-funnel-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="tam-funnel-title" className="text-lg font-semibold">Conversion funnel</h2>
          <p className="mt-1 text-sm text-slate-600">Each bar is a count of RFPs at that stage. Drop-off is shown only when the next tracked stage is smaller. Pursued can exceed confirmed fit when a bid started before the fee or WordPress bar was confirmed.</p>
          <ol className="mt-5 space-y-3" data-testid="tam-funnel">
            {model.stages.map((stage, index) => {
              const shown = stage.tracked ? stage.count : stage.assumedCount
              const prev = index === 0 ? null : model.stages[index - 1]
              const prevCount = prev ? (prev.tracked ? prev.count : prev.assumedCount) : null
              const drop = prevCount && shown <= prevCount ? Math.round(((prevCount - shown) / prevCount) * 1000) / 10 : null
              const leak = model.biggestLeak && stage.label === model.biggestLeak.to
              return (
                <li key={stage.id} className={cn('rounded-2xl border p-3', leak ? 'border-[#0644ED] bg-[#eef4ff]' : 'border-slate-200')}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {stage.label}
                      {!stage.tracked ? <span className="ml-2 text-xs font-bold uppercase tracking-wide text-slate-500">Assumption</span> : null}
                    </p>
                    <p className="text-sm font-semibold tabular-nums text-[#0644ED]">
                      {shown} {stage.tracked ? 'RFPs' : 'assumed'}
                      {drop != null ? <span className="ml-2 text-xs font-medium text-slate-600">{drop}% drop from {prev.label}</span> : null}
                    </p>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(4, (shown / maxStage) * 100)}%`, background: leak ? TAM_BLUE : TAM_SKY }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{stage.note}</p>
                  {leak ? (
                    <p className="mt-1 text-xs font-semibold text-[#0644ED]" data-testid="tam-biggest-leak">
                      Biggest measured leak: {model.biggestLeak.lost} RFPs drop from {model.biggestLeak.from} to {model.biggestLeak.to} ({model.biggestLeak.drop}%). Most of that is missing budget or platform data.
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </section>

        <section aria-labelledby="tam-lose-title" className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 id="tam-lose-title" className="text-lg font-semibold">Where we lose them</h2>
            <p className="mt-1 text-sm text-slate-600">Capacity, deadlines, and the gaps the tracker actually records.</p>
            <ul className="mt-4 space-y-2">
              {PROCESS_STEPS.map((step) => {
                const live = model.stepCounts.find((item) => item.number === step.number)
                return (
                  <li key={step.number} className="rounded-2xl bg-slate-50 px-3 py-2">
                    <p className="text-sm font-semibold text-slate-900">{step.number}. {step.owner} — {step.task}</p>
                    <p className="text-xs text-slate-600">{live ? `${live.done} RFPs have this step checked in Supabase` : 'Not tracked'}</p>
                    {step.note ? <p className="mt-1 text-xs text-slate-500">{step.note}</p> : null}
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="space-y-4">
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold">Time to submit vs due dates</h3>
              <p className="mt-2 text-sm text-slate-700">
                {model.submittedOnTime.length} of {model.counts.submitted} submitted RFPs have a submitted date on or before the due date.
                {model.missed.length ? ` ${model.missed.map((rfp) => rfp.shortName).join(', ')} is past due and still ${model.missed[0].status}.` : ' No open past-due unsubmitted RFPs besides the closed list.'}
              </p>
              <p className="mt-2 text-sm text-slate-700">
                {model.counts.progressTracked} of {model.counts.found} RFPs have any sign-off row in Supabase.
                Hours per bid are not tracked.
              </p>
            </article>
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold">Missed deadlines and no-bid reasons</h3>
              <p className="mt-2 text-sm text-slate-700">
                Missed / never submitted after due date: {model.counts.missed}.
                Pass / no-bid status recorded: {model.counts.pass}. No-bid reasons are not a tracked field.
              </p>
              <p className="mt-2 text-sm text-slate-700">
                Open RFPs still New: {model.open.filter((rfp) => rfp.status === 'New').length}.
                That is the capacity leak: work has not started, or the start was never saved.
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="tam-playbook-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="tam-playbook-title" className="text-lg font-semibold">How we win</h2>
          <p className="mt-1 text-sm text-slate-600">A swimlane by role. Only A and B tiers proceed to a bid.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {PLAYBOOK.map((item) => (
              <article key={item.title} className="rounded-2xl border border-slate-200 bg-[#f8fbff] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#0644ED]">{item.role}</p>
                <h3 className="mt-1 text-sm font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{item.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <p className="rounded-xl bg-[#0644ED] px-3 py-2 text-sm font-semibold text-white">A · pursue now</p>
            <p className="rounded-xl bg-[#40B4E5] px-3 py-2 text-sm font-semibold text-slate-950">B · pursue if capacity remains</p>
            <p className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-800">C · no-bid unless Justin overrides</p>
          </div>
        </section>

        <section aria-labelledby="tam-capacity-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#0644ED]" />
            <h2 id="tam-capacity-title" className="text-lg font-semibold">Capacity model</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Defaults use live counts where they exist. Win rate, hours, and revenue per win are assumptions.
            Observed submissions: {model.counts.submitted} recorded. Calculator starts at 1 bid/week from that recent pace.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ASSUMPTION_FIELDS.map((field) => (
              <AssumptionInput
                key={field.key}
                field={field}
                value={assumptions[field.key] ?? DEFAULT_ASSUMPTIONS[field.key]}
                onChange={updateAssumption}
              />
            ))}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3" data-testid="tam-capacity-outputs">
            <StatCard label="Bids / month" value={capacity.bidsPerMonth} note={`Feasible bids/week ${capacity.feasibleBidsPerWeek} after the hours cap.`} />
            <StatCard label="Expected wins / month" value={capacity.winsPerMonth} note={`Uses assumed win rate ${assumptions.winRatePct}%.`} />
            <StatCard label="Expected new annual revenue" value={formatMoney(capacity.annualRevenue)} note="Wins/month × 12 × assumed revenue per win." />
          </div>
          {capacity.overCapacity ? (
            <p className="mt-3 text-sm font-semibold text-[#0644ED]">Chosen bid pace needs {capacity.hoursNeeded} hours/week; available hours are {assumptions.teamHoursPerWeek}.</p>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Chosen bid pace fits inside the assumed weekly hours.</p>
          )}
        </section>

        <section aria-labelledby="tam-queue-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tam-queue-title" className="text-lg font-semibold">Today’s queue</h2>
              <p className="mt-1 text-sm text-slate-600">{model.queue.length} open RFPs, sorted by due date. Fit score is 0–10 from the five go / no-go factors.</p>
            </div>
            <Link to="/rfps" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#0644ED] px-4 text-sm font-semibold text-[#0644ED] hover:bg-[#eef4ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40B4E5]">
              <ClipboardList className="h-4 w-4" /> Open /rfps
            </Link>
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="min-w-full text-left text-sm" data-testid="tam-queue-table">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-2 py-2 font-bold">Due</th>
                  <th className="px-2 py-2 font-bold">RFP</th>
                  <th className="px-2 py-2 font-bold">Type</th>
                  <th className="px-2 py-2 font-bold">Status</th>
                  <th className="px-2 py-2 font-bold">Fit score</th>
                  <th className="px-2 py-2 font-bold">Tier</th>
                  <th className="px-2 py-2 font-bold">Owner</th>
                </tr>
              </thead>
              <tbody>
                {model.queue.map((rfp) => (
                  <tr key={rfp.id} className="border-b border-slate-100 hover:bg-[#f4f8ff]" data-testid="tam-queue-row">
                    <td className="px-2 py-3 tabular-nums">
                      <div className="font-semibold text-slate-900">{formatRfpDate(rfp.dueDate)}</div>
                      <div className="text-xs text-slate-500">{daysLeftLabel(rfp.daysLeft)}</div>
                    </td>
                    <td className="px-2 py-3">
                      <Link to="/rfps" className="font-semibold text-[#0644ED] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40B4E5]">
                        {rfp.shortName}
                      </Link>
                      <div className="text-xs text-slate-500">{rfp.agency}</div>
                    </td>
                    <td className="px-2 py-3 text-slate-700">{workTypeLabel(rfp)}</td>
                    <td className="px-2 py-3">
                      <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">{rfp.status}</span>
                    </td>
                    <td className="px-2 py-3 font-semibold tabular-nums">{rfp.score}</td>
                    <td className="px-2 py-3">
                      <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-bold', TIER_STYLE[rfp.tier])}>{rfp.tier}</span>
                    </td>
                    <td className="px-2 py-3 text-slate-700">{rfp.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 space-y-3 md:hidden" data-testid="tam-queue-cards">
            {model.queue.map((rfp) => (
              <article key={rfp.id} className="rounded-2xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <Link to="/rfps" className="font-semibold text-[#0644ED] hover:underline">{rfp.shortName}</Link>
                  <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-bold', TIER_STYLE[rfp.tier])}>{rfp.tier}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{rfp.agency}</p>
                <p className="mt-2 text-sm text-slate-800">{formatRfpDate(rfp.dueDate)} · {daysLeftLabel(rfp.daysLeft)}</p>
                <p className="mt-1 text-xs text-slate-600">Score {rfp.score} · {rfp.status} · Owner {rfp.owner}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="tam-moves-title" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="tam-moves-title" className="text-lg font-semibold">To win more, we need…</h2>
          <ol className="mt-4 space-y-3">
            {model.leverage.map((move, index) => (
              <li key={move.title} className="rounded-2xl bg-[#f4f8ff] p-4">
                <p className="text-sm font-semibold text-slate-950">{index + 1}. {move.title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">{move.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
