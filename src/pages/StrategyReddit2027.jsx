import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

export default function StrategyReddit2027() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">
          Strategy 2027
        </Link>
        <div className="mt-4">
          <PageHeader
            title="Reddit"
            description="A 2027 community channel. Not a direct ad channel."
          />
        </div>
        <div className="mt-2 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">Community</div>
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-lg font-semibold text-slate-900">Listen and answer questions.</p>
          <p className="mt-2 text-sm leading-6 text-slate-700">Aim for a couple of helpful senior living replies a week. Drafts can be written with AI. Justin posts them from his own account.</p>
        </div>
        <ul className="mt-6 space-y-3">
          <li className="rounded-xl border bg-card p-4 text-sm text-slate-700">No self-promotional “best agencies” lists.</li>
          <li className="rounded-xl border bg-card p-4 text-sm text-slate-700">This is not a place to run ads or drop a sales pitch.</li>
          <li className="rounded-xl border bg-card p-4 text-sm text-slate-700">Helpful replies only, in Justin’s voice, from Justin’s account.</li>
        </ul>
      </div>
    </div>
  )
}
