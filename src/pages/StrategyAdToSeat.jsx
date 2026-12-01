import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const SITE = 'https://adtoseat.com/'

const PATH = [
  { n: '1', label: 'Ad click' },
  { n: '2', label: 'Inquiry' },
  { n: '3', label: 'Tour' },
  { n: '4', label: 'Application' },
  { n: '5', label: 'Enrolled' },
]

const ROLES = [
  { title: 'Proof, not just leads', body: 'Schools see enrolled students and what each enrollment cost. An inquiry count is not the result.', tone: 'border-orange-200 bg-orange-50', kicker: 'text-brand-orange' },
  { title: 'A reason to pick Brandastic', body: 'The school can see which ads filled seats, and it approves what goes back to Google.', tone: 'border-blue-200 bg-blue-50', kicker: 'text-[#1644ED]' },
  { title: 'A possible SaaS line', body: 'It can stand on its own, sold to schools Brandastic does not run ads for. Price is not set.', tone: 'border-emerald-200 bg-emerald-50', kicker: 'text-emerald-700' },
]

const STEPS = [
  { id: 'live', date: 'Dec 1, 2026', owner: 'Justin', task: 'AdToSeat is live at adtoseat.com. Keep this page pointed at that site.' },
  { id: 'price', date: 'Date TBD', owner: 'Justin', task: 'Set a standalone SaaS price. Amount: TBD. Do not publish a number until then.' },
  { id: 'who', date: 'Date TBD', owner: 'Justin', task: 'Decide the first schools that use it outside accounts Brandastic already runs.' },
  { id: 'label', date: 'Dec 1, 2026', owner: 'Brandastic team', task: 'When showing the homepage dashboard, say the 16 enrolled, $130 cost per enrolled, and 43 inquiries are example data.' },
  { id: 'google', date: 'Date TBD', owner: 'Brandastic team', task: 'Write the rule for which school-approved enrollments go back to Google. Nothing is sent without the school’s yes.' },
]

function Checklist({ rows }) {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem('brandastic-adtoseat-2027') || '{}') } catch { return {} }
  })
  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try { localStorage.setItem('brandastic-adtoseat-2027', JSON.stringify(next)) } catch { /* checkbox still flips this visit */ }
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

export default function StrategyAdToSeat() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader title="AdToSeat" description="Brandastic’s product for private schools, charters, and colleges. Live as of Dec 1, 2026." />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">What you see</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">Cost per enrolled</p>
            <p className="mt-1 text-xs text-slate-600">Not cost per inquiry.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">The path</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">Click to seat</p>
            <p className="mt-1 text-xs text-slate-600">One family, one record.</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Who approves</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">The school</p>
            <p className="mt-1 text-xs text-slate-600">They choose what goes back to Google.</p>
          </article>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {PATH.map((step, index) => (
            <div key={step.n} className="flex items-center gap-2">
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-800">{step.n}. {step.label}</span>
              {index < PATH.length - 1 ? <span className="text-slate-300" aria-hidden="true">→</span> : null}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a href={SITE} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full bg-[#1644ED] px-5 py-3 text-sm font-semibold text-white hover:opacity-90">Open adtoseat.com</a>
          <a href={SITE} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">adtoseat.com</a>
        </div>

        <figure className="mt-6 overflow-hidden rounded-2xl border bg-white shadow-sm">
          <a href={SITE} target="_blank" rel="noreferrer">
            <img src="/adtoseat-homepage.png" alt="AdToSeat homepage on December 1, 2026. The dashboard numbers are example data." className="w-full" />
          </a>
          <figcaption className="border-t px-4 py-3 text-xs leading-5 text-slate-500">Homepage on Dec 1, 2026. The 16 enrolled, $130 cost per enrolled, and 43 inquiries in that dashboard are example data, not a school’s results.</figcaption>
        </figure>

        <section className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Example data only</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <p className="text-sm"><span className="block text-2xl font-semibold text-slate-900">16</span>enrolled, on the demo</p>
            <p className="text-sm"><span className="block text-2xl font-semibold text-slate-900">$130</span>cost per enrolled, on the demo</p>
            <p className="text-sm"><span className="block text-2xl font-semibold text-slate-900">43</span>inquiries, on the demo</p>
          </div>
          <p className="mt-3 text-sm text-slate-700">These three numbers are sample data on adtoseat.com. They are not a customer count and not a Brandastic result.</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">What it is</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">AdToSeat, by Brandastic, traces every family from the ad click to the enrolled student. The school sees cost per enrolled. The school approves which conversions get sent back to Google. It is for private schools, charters, and colleges.</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">The 2027 role</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {ROLES.map((item) => (
              <article key={item.title} className={`rounded-xl border p-4 ${item.tone}`}>
                <p className={`text-[11px] font-bold uppercase tracking-wide ${item.kicker}`}>Education niche</p>
                <h3 className="mt-1 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Next steps</h2>
          <p className="mt-1 text-sm text-slate-500">Dates and prices that are not decided stay marked TBD.</p>
          <Checklist rows={STEPS} />
        </section>
      </div>
    </div>
  )
}
