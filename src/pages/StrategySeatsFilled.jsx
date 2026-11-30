import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Target } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import './education.css'

const LESSONS = [
  { n: '1', title: 'The offer comes first', body: 'The promise has to be clear before the ads, the pages, or the outreach.', tone: 'border-orange-200 bg-orange-50', kicker: 'text-brand-orange' },
  { n: '2', title: 'Promotion, then product', body: 'Promotion is what gets a business to $1 million. The product is what gets it to $10 million.', tone: 'border-blue-200 bg-blue-50', kicker: 'text-[#1644ED]' },
  { n: '3', title: 'Customers fund growth', body: 'A client’s net cash in the first 30 days should be more than 2 times the cost to acquire and serve them.', tone: 'border-emerald-200 bg-emerald-50', kicker: 'text-emerald-700' },
  { n: '4', title: 'Same service, much higher price', body: 'The same work can be priced far higher when it is sold to a narrow buyer with a specific result.', tone: 'border-violet-200 bg-violet-50', kicker: 'text-violet-700' },
  { n: '5', title: 'Find the true bottleneck', body: 'The weak link is the one constraint. Fixing anything else does not move the result.', tone: 'border-amber-200 bg-amber-50', kicker: 'text-amber-800' },
  { n: '6', title: 'Confidence comes from reps', body: 'The lesson is reps, on the order of 100 a day, not a single perfect pitch.', tone: 'border-sky-200 bg-sky-50', kicker: 'text-sky-800' },
  { n: '7', title: 'Think in 10 years', body: 'Decide as if the niche still matters in 10 years, not as if the quarter has to pay for everything.', tone: 'border-slate-200 bg-slate-50', kicker: 'text-slate-600' },
]

const PROOF = [
  { label: 'CalOPS leads', value: '1,500+', note: 'Leads a month. Published case result. Not a 2027 target.', tone: 'border-orange-200 bg-orange-50', kicker: 'text-brand-orange' },
  { label: 'CalOPS return', value: '118x', note: 'Return on ad spend. Published case result.', tone: 'border-blue-200 bg-blue-50', kicker: 'text-[#1644ED]' },
  { label: 'Ricoh leads', value: '3,550', note: 'Leads every 30 days. Published case result.', tone: 'border-emerald-200 bg-emerald-50', kicker: 'text-emerald-700' },
  { label: 'Ricoh return', value: '120x', note: 'Return on ad spend. Published case result.', tone: 'border-violet-200 bg-violet-50', kicker: 'text-violet-700' },
]

const STEPS = [
  { id: 'draft', date: 'Dec 1, 2026', owner: 'Justin', task: 'Treat this page as the draft one-pager and mark what to keep.' },
  { id: 'bottleneck', date: 'Dec 8, 2026', owner: 'Justin', task: 'Answer the bottleneck questions: offer, sales follow-up, or delivery.' },
  { id: 'fee', date: 'Dec 15, 2026', owner: 'Brandastic team', task: 'Write the AdToSeat setup fee as TBD dollars. Do not publish a number yet.' },
  { id: 'schools', date: 'Jan 5, 2027', owner: 'Justin', task: 'Name the first private and charter schools with open seats.' },
  { id: 'report', date: 'Jan 19, 2027', owner: 'Brandastic team', task: 'Draft the AdToSeat report that ties an ad to an enrolled student.' },
  { id: 'senior', date: 'Feb 2, 2027', owner: 'Justin', task: 'Write the matching Move-ins one-pager for senior living.' },
  { id: 'proof', date: 'Feb 16, 2027', owner: 'Brandastic team', task: 'Turn one allowed proof point into a case study and ask for a review.' },
  { id: 'decide', date: 'Mar 1, 2027', owner: 'Justin', task: 'Decide whether Seats Filled and Move-ins are the offers we sell.' },
]

function Checklist({ storageKey, rows }) {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') } catch { return {} }
  })
  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* checkbox still flips this visit */ }
      return next
    })
  }
  return (
    <ol className="mt-4 space-y-2">
      {rows.map((row) => (
        <li key={row.id} className="rounded-xl border bg-white p-3">
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input type="checkbox" className="mt-1" checked={!!done[row.id]} onChange={() => toggle(row.id)} />
            <span>
              <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">{row.date} · {row.owner}</span>
              <span className={done[row.id] ? 'line-through decoration-slate-400' : ''}>{row.task}</span>
            </span>
          </label>
        </li>
      ))}
    </ol>
  )
}

export default function StrategySeatsFilled() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader title="Seats Filled Offer (Hormozi playbook)" description="Private and charter schools, and a matching offer for senior living." />
        </div>
        <p className="max-w-2xl text-sm text-slate-500">
          Lessons from Alex Hormozi as shared by Nathan Chan (
          <a href="https://x.com/nathanhchan/status/2127425480521330706" target="_blank" rel="noreferrer" className="font-medium text-brand-orange hover:underline">x.com/nathanhchan</a>
          ). The case numbers below are the only results used on this page.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PROOF.map((item) => (
            <article key={item.label} className={`rounded-xl border p-4 ${item.tone}`}>
              <p className={`text-[11px] font-bold uppercase tracking-wide ${item.kicker}`}>{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{item.value}</p>
              <p className="mt-1 text-xs text-slate-600">{item.note}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-[#1644ED] p-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wide text-white/70">The rule we can say out loud</p>
          <p className="mt-1 text-xl font-semibold">First 30 days of net cash, more than 2× the cost to acquire and serve.</p>
          <p className="mt-2 text-sm text-white/80">That is the lesson. It is not a Brandastic result, and it is not a tuition number.</p>
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Key lessons</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {LESSONS.map((item) => (
              <article key={item.n} className={`rounded-xl border p-4 ${item.tone}`}>
                <p className={`text-[11px] font-bold uppercase tracking-wide ${item.kicker}`}>Lesson {item.n}</p>
                <h3 className="mt-1 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Brandastic</p>
          <h2 className="mt-1 text-lg font-semibold">How each lesson shows up here</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
            <li><span className="font-semibold">Seats Filled.</span> The school offer is filled seats at private and charter schools. AdToSeat is how we show which ads produced enrolled students.</li>
            <li><span className="font-semibold">Move-ins.</span> The senior living offer is the same shape: filled units, with the report showing which ads produced move-ins.</li>
            <li><span className="font-semibold">They fund the first 30 days.</span> A paid setup or audit up front — AdToSeat onboarding — so acquisition is paid for by the client, not by our cash.</li>
            <li><span className="font-semibold">Price the result, not a generic retainer.</span> The price follows the value of one new student or one new resident. The school fills in the dollars. We do not publish a tuition figure.</li>
            <li><span className="font-semibold">Every win becomes proof.</span> A filled seat or a move-in becomes a case study and a review request. The only results we may cite are CalOPS (1,500+ leads a month, 118x return on ad spend) and Ricoh (120x return on ad spend, 3,550 leads every 30 days).</li>
            <li><span className="font-semibold">Stay in the niches.</span> Education and senior living are the 10-year markets. We do not add a third niche to make a quarter.</li>
          </ul>
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Value formula</h2>
          <p className="mt-1 text-sm text-slate-500">The school or community fills in the blanks. Nothing here is a quoted tuition or rent.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Input A</p>
              <p className="mt-1 font-semibold">Value of one new student or resident</p>
              <p className="mt-2 text-sm text-slate-500">They enter it. We leave it blank.</p>
            </div>
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Input B</p>
              <p className="mt-1 font-semibold">Seats or units they want filled</p>
              <p className="mt-2 text-sm text-slate-500">They enter the count.</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Value of the offer</p>
              <p className="mt-1 font-semibold">A × B</p>
              <p className="mt-2 text-sm text-slate-600">Our fee is a share of that value, decided after they fill in A and B.</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">Check: net cash from that client in the first 30 days, minus the cost to acquire them and the cost to serve them, should be more than 2 times those two costs added together.</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Offer one-pager draft</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Promise</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">We fill open seats, and AdToSeat shows which ads produced the enrolled students. For senior living: we fill empty units, and the report shows which ads produced the move-ins.</p>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Included</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">AdToSeat onboarding, the ads, and a report that names the ad behind each enrollment or move-in we can tie to a click.</p>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">How we report</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">One view: ad, then lead, then enrolled student or moved-in resident. If we cannot draw that line, we say so.</p>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Price · all amounts TBD</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">Setup: TBD. Monthly: TBD. Optional performance bonus: TBD. Do not treat these as prices. They are labels until Justin sets them.</p>
            </article>
          </div>
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm leading-6 text-slate-600"><span className="font-semibold">Risk reversal, as an idea only.</span> If the first AdToSeat report cannot tie an ad to an enrolled student or a move-in, pause the monthly fee until it can. The pause is a draft, not a promise we have made.</p>
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <div className="mb-2 flex items-center gap-2 text-brand-orange"><Target className="h-4 w-4" /><h2 className="font-semibold text-slate-900">Bottleneck check for Justin</h2></div>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>Is the weak link the offer — they do not see why a filled seat is worth paying for?</li>
            <li>Is it sales follow-up — the lead arrives and nobody calls the family?</li>
            <li>Is it delivery — we cannot show which ad produced the enrollment?</li>
            <li>Which one, if fixed, fills seats sooner?</li>
            <li>For senior living, is the weak link empty units, slow tours, or the family’s decision?</li>
          </ol>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">90 days from Dec 1, 2026</h2>
          <Checklist storageKey="brandastic-seats-filled-2027" rows={STEPS} />
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-2">
          {['Seats or units named in the offer', 'Setup fees collected in the first 30 days', 'Cost to acquire plus cost to serve', 'Net cash in 30 days compared with 2× that cost', 'Enrollments or move-ins tied to an ad', 'Case studies and review requests sent'].map((item) => (
            <article key={item} className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Track</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{item}</p>
              <p className="mt-1 text-xs text-slate-500">No target number on this page.</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  )
}
