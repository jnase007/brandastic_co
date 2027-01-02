import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { educationRfps } from '../data/educationRfps'
import { nonEducationMarketingRfps } from '../data/nonEducationMarketingRfps'
import { fetchEducationRfpProgress, SIGN_OFF_STEPS } from '../lib/rfpProgress'
import { fetchLaborRates } from '../lib/laborRates'
import { supabase } from '../lib/supabase'
import { formatRfpDate, formatRfpDateLong } from '../lib/rfps'
import {
  ASSUMPTION_LABELS,
  DEFAULT_ASSUMPTIONS,
  FIT_RULES,
  TRACKED_RFPS,
  buildConversionModel,
  capacityOutputs,
  highestLeverageMoves,
  loadAssumptions,
  mergeTrackedRfps,
  namedOwnerCapacity,
  saveAssumptions,
} from '../lib/tamConversion'
import { cn } from '../lib/utils'

const BLUE = '#0644ED'
const SKY = '#40B4E5'

const PLAYBOOK = [
  {
    role: 'Aimee',
    color: BLUE,
    steps: ['Download the RFP and files', 'File the packet the same day it is found'],
  },
  {
    role: 'Melissa',
    color: '#0B6F99',
    steps: ['5-minute go / no-go score', 'Set up the response from past RFPs', 'AI first draft within 24h', 'Final review and approve'],
  },
  {
    role: 'Erin',
    color: '#0F766E',
    steps: ['Review and gather COI, W-9, insurance, references'],
  },
  {
    role: 'Justin',
    color: '#1E3A8A',
    steps: ['Sign and prep final docs', 'Submit', 'Debrief every loss', 'Follow up after submission'],
  },
]

function money(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0)
}

function AssumptionField({ id, label, value, suffix, onChange, hint }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-3">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label} (edit)</span>
      <span className="flex items-center gap-2">
        <input
          id={id}
          data-testid={id}
          type="number"
          min="0"
          step="any"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus-visible:border-[#0644ED] focus-visible:ring-2 focus-visible:ring-[#0644ED]/30"
        />
        {suffix ? <span className="shrink-0 text-xs font-semibold text-slate-500">{suffix}</span> : null}
      </span>
      {hint ? <span className="text-xs leading-4 text-slate-500">{hint}</span> : null}
    </label>
  )
}

function StatCard({ label, value, hint, testId, tone = 'blue' }) {
  const tones = {
    blue: 'border-[#0644ED]/20 bg-white',
    sky: 'border-[#40B4E5]/40 bg-white',
    navy: 'border-slate-200 bg-white',
  }
  return (
    <article data-testid={testId} className={cn('rounded-2xl border p-4 shadow-sm', tones[tone] || tones.blue)}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className="mt-2 text-xs leading-4 text-slate-600">{hint}</p>
    </article>
  )
}

function ScoreBar({ label, value, max, color }) {
  const width = max ? Math.max(4, Math.round((value / max) * 100)) : 0
  return (
    <div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-2 text-xs">
      <span className="font-semibold text-slate-600">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-slate-100">
        <span className="block h-full rounded-full" style={{ width: `${width}%`, background: color }} />
      </span>
      <span className="tabular-nums font-semibold text-slate-800">{value}</span>
    </div>
  )
}

export default function Tam() {
  const [now, setNow] = useState(() => new Date())
  const [progressRows, setProgressRows] = useState([])
  const [progressState, setProgressState] = useState('loading')
  const [laborRows, setLaborRows] = useState([])
  const [laborState, setLaborState] = useState('loading')
  const [assumptions, setAssumptions] = useState(() => (typeof window === 'undefined' ? { ...DEFAULT_ASSUMPTIONS } : loadAssumptions()))

  useEffect(() => {
    document.title = 'RFP conversion'
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const rows = await fetchEducationRfpProgress(supabase)
        if (!cancelled) {
          setProgressRows(rows)
          setProgressState('live')
        }
      } catch (error) {
        console.warn('RFP progress unavailable on /tam.', error?.message || error)
        if (!cancelled) setProgressState('fallback')
      }
      try {
        const labor = await fetchLaborRates()
        if (!cancelled) {
          setLaborRows(labor?.rows || [])
          setLaborState(labor?.rows ? 'live' : 'fallback')
        }
      } catch (error) {
        console.warn('Labor rates unavailable on /tam.', error?.message || error)
        if (!cancelled) setLaborState('fallback')
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const tracked = useMemo(() => mergeTrackedRfps(progressRows), [progressRows])
  const model = useMemo(() => buildConversionModel(tracked, now, assumptions), [tracked, now, assumptions])
  const capacity = useMemo(() => namedOwnerCapacity(laborRows, assumptions), [laborRows, assumptions])
  const outputs = useMemo(() => capacityOutputs(assumptions), [assumptions])
  const moves = useMemo(() => highestLeverageMoves(model), [model])
  const maxStage = Math.max(...model.stages.map((stage) => Number(stage.count) || 0), 1)

  const updateAssumption = (key, raw) => {
    const parsed = raw === '' ? 0 : Number(raw)
    let value = Number.isFinite(parsed) ? parsed : 0
    if (value < 0) value = 0
    if ((key === 'winRatePct' || key === 'shortlistRatePct' || key === 'rfpHoursSharePct') && value > 100) value = 100
    setAssumptions((current) => {
      const next = { ...current, [key]: value }
      saveAssumptions(next)
      return next
    })
  }

  return (
    <div className="min-h-full min-w-0 bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-col gap-6">
        <header className="overflow-hidden rounded-3xl border border-[#0644ED]/15 bg-white shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-[#0644ED] to-[#40B4E5]" />
          <div className="p-5 lg:p-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0644ED]">Sales · RFP conversion</p>
            <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-slate-900">It is not a lack of RFPs. It is how we convert them.</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Justin Nassie, President and Founder. This page counts the {model.found} RFPs currently on the Brandastic tracker
              ({educationRfps.length} education, {nonEducationMarketingRfps.length} non-education). Status and the 6-step sign-off come from
              Supabase table <span className="font-semibold text-slate-800">education_rfp_progress</span>
              {progressState === 'live' ? ' (live)' : progressState === 'loading' ? ' (loading)' : ' (catalog defaults; live progress unavailable)'}.
              Intake dates are not stored, so “per day / per week” below is deadline density on this tracker, not a market-wide daily feed.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/rfps" className="inline-flex h-10 items-center rounded-full bg-[#0644ED] px-4 text-sm font-semibold text-white hover:bg-[#0536c4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644ED] focus-visible:ring-offset-2">
                Open the RFP tracker
              </Link>
              <a href="#queue" className="inline-flex h-10 items-center rounded-full border border-[#0644ED] bg-white px-4 text-sm font-semibold text-[#0644ED] hover:bg-[#0644ED] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644ED] focus-visible:ring-offset-2">
                Today’s queue
              </a>
            </div>
          </div>
        </header>

        <section aria-label="Hero stats" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            testId="tam-stat-deadlines"
            label="Deadlines on this tracker"
            value={`${model.deadlinesPerWeek}/week`}
            hint={`${model.found} tracked RFPs with due dates from ${formatRfpDate(model.firstDue)} to ${formatRfpDate(model.lastDue)} (${model.spanDays} days). About ${model.deadlinesPerDay} deadlines per day across that window. Found-per-day is not tracked.`}
          />
          <StatCard
            testId="tam-stat-fit"
            tone="sky"
            label="Matching fit criteria"
            value={`${model.fitYes} of ${model.found}`}
            hint={`${model.fitShare}% meet the rules. ${FIT_RULES.website} ${FIT_RULES.marketing} ${model.fitUnknown} still unconfirmed. ${model.fitNo} clearly not a fit.`}
          />
          <StatCard
            testId="tam-stat-pursued"
            label="Pursued"
            value={model.go}
            hint={`Go decision = Reviewing, In progress, Submitted, Won, or Lost. Names: ${model.pursuedNames.join(', ') || 'none'}.`}
          />
          <StatCard
            testId="tam-stat-submitted"
            tone="sky"
            label="Submitted"
            value={model.submitted}
            hint={`Submitted, Won, or Lost, or a saved submitted date. Names: ${model.submittedNames.join(', ') || 'none'}.`}
          />
          <StatCard
            testId="tam-stat-won"
            label="Won"
            value={model.won}
            hint={`Won is a tracker status. Lost marked: ${model.lost}. Pass marked: ${model.passed}. Win rate is not computed from outcomes because Won and Lost are both ${model.won + model.lost}.`}
          />
          <StatCard
            testId="tam-stat-open"
            tone="navy"
            label="Open right now"
            value={model.open}
            hint={`${model.closed} past due. ${model.dueSoon} open RFPs due within 7 days. ${model.inProgress} in Reviewing or In progress.`}
          />
        </section>

        <section aria-labelledby="tam-mix-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="tam-mix-title" className="text-lg font-semibold text-slate-900">Mix by type</h2>
          <p className="mt-1 text-sm text-slate-600">Counts are tracked RFPs, not dollars. Website RFPs: {model.websites}. Marketing RFPs: {model.marketing}. Both: {model.both}. Education: {model.education}. Non-education: {model.nonEducation}.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <ScoreBar label="Websites" value={model.websites} max={model.found} color={BLUE} />
            <ScoreBar label="Marketing" value={model.marketing} max={model.found} color={SKY} />
            <ScoreBar label="Both" value={model.both} max={model.found} color="#1E3A8A" />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            WordPress required: {model.wordpressRequired}. CMS open / WordPress allowed: {model.wordpressOpen}. Website platform unknown: {model.wordpressUnknown}.
          </p>
        </section>

        <section aria-labelledby="tam-funnel-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tam-funnel-title" className="text-lg font-semibold text-slate-900">Conversion funnel</h2>
              <p className="mt-1 text-sm text-slate-600">Each bar is a count of RFPs. Drop-off is the share lost from the prior stage. Won is not treated as the biggest leak while submitted bids have no Won or Lost outcome yet.</p>
            </div>
            <p data-testid="tam-biggest-leak" className="rounded-full bg-[#0644ED] px-3 py-1 text-xs font-bold text-white">
              Biggest tracked leak: {model.biggestLeak.label} ({model.biggestLeak.dropFromPrior}% drop)
            </p>
          </div>
          <ol className="mt-5 flex flex-col gap-3">
            {model.stages.map((stage, index) => (
              <li key={stage.id} data-testid={`tam-funnel-${stage.id}`} className={cn('rounded-xl border p-3', stage.id === model.biggestLeak.id ? 'border-[#0644ED] bg-[#0644ED]/5' : 'border-slate-200')}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{index + 1}. {stage.label}</p>
                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {stage.count}{stage.assumed ? ' assumed' : ''}
                    {index > 0 ? <span className="ml-2 text-xs font-bold text-[#0644ED]">{stage.dropFromPrior}% drop</span> : null}
                  </p>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(3, (Number(stage.count) / maxStage) * 100)}%`, background: index % 2 === 0 ? BLUE : SKY }} />
                </div>
                <p className="mt-2 text-xs leading-4 text-slate-600">{stage.note}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="tam-lose-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="tam-lose-title" className="text-lg font-semibold text-slate-900">Where we lose them</h2>
          <p className="mt-1 text-sm text-slate-600">Diagnosis uses tracker status, due dates, and the 6-step sign-off. Hours per bid are not logged, so capacity math uses editable assumptions.</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-900">6-step process</h3>
              <ol className="mt-3 flex flex-col gap-2">
                {SIGN_OFF_STEPS.map((step) => {
                  const done = model.stepCounts.find((item) => item.key === step.key)?.done || 0
                  return (
                    <li key={step.key} className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                      <span>
                        <span className="block text-sm font-semibold text-slate-900">{step.number}. {step.owner}</span>
                        <span className="block text-xs text-slate-600">{step.task}</span>
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#0644ED]">{done} checked</span>
                    </li>
                  )
                })}
              </ol>
              <p className="mt-3 text-xs text-slate-500">Checked counts are RFPs with that step saved in Supabase. Only {progressRows.length} progress rows exist today.</p>
            </div>
            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Time-to-submit vs due dates</h3>
                <p className="mt-2 text-sm text-slate-600">{model.submitted} submitted. {model.submittedLate} submitted after the due date. {model.dueSoon} still open and due within 7 days.</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Missed deadlines</h3>
                <p className="mt-2 text-sm text-slate-600">
                  {model.missed} past-due RFP{model.missed === 1 ? '' : 's'} never reached Submitted
                  {model.missedNames.length ? `: ${model.missedNames.join(', ')}` : ''}.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">No-bid reasons</h3>
                <p className="mt-2 text-sm text-slate-600">Pass is a tracker status. {model.passed} RFPs are marked Pass. No separate no-bid reason field is stored.</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Named-owner weekly capacity</h3>
                <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-700">
                  {capacity.people.map((person) => (
                    <li key={person.key}>
                      {person.label}: {person.weeklyCapacity == null ? 'not available' : `${person.weeklyCapacity} h/week`}
                      <span className="text-xs text-slate-500"> · {person.source}{laborState === 'live' && person.source.startsWith('labor') ? ', live' : ''}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">These hours are total weekly capacity, not RFP-only time. The calculator uses an editable RFP-hours assumption.</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="tam-playbook-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="tam-playbook-title" className="text-lg font-semibold text-slate-900">How we tackle every RFP</h2>
          <p className="mt-1 text-sm text-slate-600">A conversion playbook by role. Pricing in the library: $175/hr marketing and $200/hr web.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {PLAYBOOK.map((lane) => (
              <article key={lane.role} className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-bold" style={{ color: lane.color }}>{lane.role}</p>
                <ol className="mt-3 flex flex-col gap-2">
                  {lane.steps.map((step) => (
                    <li key={step} className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium leading-4 text-slate-700">{step}</li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            <article className="rounded-xl bg-[#0644ED] p-4 text-white">
              <h3 className="text-sm font-semibold">5-minute go / no-go</h3>
              <p className="mt-2 text-xs leading-5 text-white/90">Score fit, budget, WordPress, incumbency, tracker scope match, and deadline. A = 75+ and confirmed fit. B = 55–74. C = pass, partner, or hard fail.</p>
            </article>
            <article className="rounded-xl bg-[#40B4E5] p-4 text-slate-950">
              <h3 className="text-sm font-semibold">Tiered response</h3>
              <p className="mt-2 text-xs leading-5">A-tier = full custom. B-tier = 70% reusable library plus AI draft. C-tier = pass, or partner / sub.</p>
            </article>
            <article className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Library, questions, debrief, follow-up</h3>
              <p className="mt-2 text-xs leading-5 text-slate-600">Keep case studies, bios, insurance, W-9, references, and pricing ready. Submit questions early. Debrief every loss. Follow up after every submission.</p>
            </article>
          </div>
        </section>

        <section aria-labelledby="tam-capacity-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="tam-capacity-title" className="text-lg font-semibold text-slate-900">Capacity model</h2>
          <p className="mt-1 text-sm text-slate-600">
            Defaults that are not in the data are labeled assumptions. Annual contract value defaults to {money(model.feeAnchors.median || DEFAULT_ASSUMPTIONS.annualContractValue)},
            the median of {model.feeAnchors.anchors.length} records with an annual agency-fee figure
            {model.feeAnchors.anchors.length ? ` (${model.feeAnchors.anchors.map((item) => item.name).join(', ')})` : ''}.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <AssumptionField id="tam-input-bids" label={ASSUMPTION_LABELS.bidsPerWeek} value={assumptions.bidsPerWeek} suffix="/week" onChange={(value) => updateAssumption('bidsPerWeek', value)} />
            <AssumptionField id="tam-input-hours-a" label={ASSUMPTION_LABELS.hoursA} value={assumptions.hoursA} suffix="hours" onChange={(value) => updateAssumption('hoursA', value)} />
            <AssumptionField id="tam-input-hours-b" label={ASSUMPTION_LABELS.hoursB} value={assumptions.hoursB} suffix="hours" onChange={(value) => updateAssumption('hoursB', value)} />
            <AssumptionField id="tam-input-team-hours" label={ASSUMPTION_LABELS.teamHoursWeek} value={assumptions.teamHoursWeek} suffix="hours" onChange={(value) => updateAssumption('teamHoursWeek', value)} hint={`Named-owner capacity × assumed RFP share ≈ ${capacity.assumedRfpHours} h/week.`} />
            <AssumptionField id="tam-input-win-rate" label={ASSUMPTION_LABELS.winRatePct} value={assumptions.winRatePct} suffix="%" onChange={(value) => updateAssumption('winRatePct', value)} />
            <AssumptionField id="tam-input-shortlist" label={ASSUMPTION_LABELS.shortlistRatePct} value={assumptions.shortlistRatePct} suffix="%" onChange={(value) => updateAssumption('shortlistRatePct', value)} />
            <AssumptionField id="tam-input-acv" label={ASSUMPTION_LABELS.annualContractValue} value={assumptions.annualContractValue} suffix="USD" onChange={(value) => updateAssumption('annualContractValue', value)} />
            <AssumptionField id="tam-input-erin" label={ASSUMPTION_LABELS.erinWeeklyHours} value={assumptions.erinWeeklyHours} suffix="hours" onChange={(value) => updateAssumption('erinWeeklyHours', value)} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard testId="tam-out-bids" label="Bids / month" value={outputs.bidsMonth} hint={`Uses the lower of chosen bids and capacity. Hours per mixed bid: ${outputs.hoursPerBid} (30% A-tier / 70% B-tier assumption).`} />
            <StatCard testId="tam-out-wins" tone="sky" label="Expected wins / month" value={outputs.winsMonth} hint={`Bids/month × assumed win rate ${assumptions.winRatePct}%.`} />
            <StatCard testId="tam-out-revenue" label="Expected new annual revenue" value={money(outputs.revenueYear)} hint="Wins/month × 12 × assumed annual contract value." />
            <StatCard testId="tam-out-capacity" tone="navy" label="Capacity bids / week" value={outputs.capacityBidsWeek} hint={outputs.constrained ? 'Chosen bid volume is above assumed team hours.' : 'Assumed team hours cover the chosen bid volume.'} />
          </div>
        </section>

        <section id="queue" aria-labelledby="tam-queue-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tam-queue-title" className="text-lg font-semibold text-slate-900">Today’s queue</h2>
              <p className="mt-1 text-sm text-slate-600">{model.openQueue.length} open RFPs, sorted by due date. Fit score is the 5-minute go / no-go. Open a row on the tracker for files and sign-off.</p>
            </div>
            <Link to="/rfps" className="rounded-sm text-sm font-semibold text-[#0644ED] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644ED] focus-visible:ring-offset-2">View all on /rfps</Link>
          </div>
          <div className="mt-4 hidden overflow-x-auto lg:block">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-2 py-2">Due</th>
                  <th className="px-2 py-2">RFP</th>
                  <th className="px-2 py-2">Fit</th>
                  <th className="px-2 py-2">Score</th>
                  <th className="px-2 py-2">Tier</th>
                  <th className="px-2 py-2">Owner</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {model.openQueue.map((rfp) => (
                  <tr key={rfp.id} data-testid="tam-queue-row" className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-2 py-2 tabular-nums text-slate-700">{formatRfpDateLong(rfp.dueDate)}</td>
                    <td className="px-2 py-2">
                      <Link to="/rfps" className="rounded-sm font-semibold text-[#0644ED] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644ED] focus-visible:ring-offset-2">{rfp.shortName}</Link>
                      <span className="mt-0.5 block text-xs text-slate-500">{rfp.agency}</span>
                    </td>
                    <td className="px-2 py-2 font-semibold capitalize text-slate-800">{rfp.scored.fit.fit}</td>
                    <td className="px-2 py-2 tabular-nums font-semibold text-slate-900">{rfp.scored.score}</td>
                    <td className="px-2 py-2">
                      <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-bold', rfp.tier === 'A' ? 'bg-[#0644ED] text-white' : rfp.tier === 'B' ? 'bg-[#40B4E5] text-slate-950' : 'bg-slate-200 text-slate-800')}>
                        {rfp.tier}-tier
                      </span>
                    </td>
                    <td className="px-2 py-2 text-slate-700">{rfp.owner}</td>
                    <td className="px-2 py-2 text-slate-700">{rfp.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col gap-3 lg:hidden">
            {model.openQueue.map((rfp) => (
              <article key={rfp.id} data-testid="tam-queue-card" className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <Link to="/rfps" className="rounded-sm font-semibold leading-5 text-[#0644ED] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0644ED] focus-visible:ring-offset-2">{rfp.shortName}</Link>
                  <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-bold', rfp.tier === 'A' ? 'bg-[#0644ED] text-white' : rfp.tier === 'B' ? 'bg-[#40B4E5] text-slate-950' : 'bg-slate-200 text-slate-800')}>
                    {rfp.tier}-tier
                  </span>
                </div>
                <p className="mt-1 text-xs leading-4 text-slate-600">{rfp.agency}</p>
                <p className="mt-2 text-sm text-slate-700">Due {formatRfpDateLong(rfp.dueDate)} · Score {rfp.scored.score} · Fit {rfp.scored.fit.fit}</p>
                <p className="mt-1 text-sm text-slate-700">Owner {rfp.owner} · {rfp.status}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="tam-targets-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 id="tam-targets-title" className="text-lg font-semibold text-slate-900">To convert more, we need…</h2>
          <p className="mt-1 text-sm text-slate-600">The 3 highest-leverage moves from the current tracker counts.</p>
          <ol className="mt-4 grid gap-3 lg:grid-cols-3">
            {moves.map((move, index) => (
              <li key={move.title} data-testid="tam-move" className="rounded-xl border border-[#0644ED]/15 bg-[#0644ED]/5 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#0644ED]">Move {index + 1}</p>
                <h3 className="mt-1 text-sm font-semibold text-slate-900">{move.title}</h3>
                <p className="mt-2 text-sm leading-5 text-slate-600">{move.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-xs text-slate-600">
          Catalog source: the same RFP list as /rfps ({TRACKED_RFPS.length} records). This page does not write RFP records.
          Assumption edits stay in this browser only.
        </p>
      </div>
    </div>
  )
}
