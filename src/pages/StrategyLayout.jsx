import { Suspense } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { STRATEGY_ASSETS, STRATEGY_SECTIONS } from '../lib/strategyAssets'
import './education.css'

function AssetLink({ item }) {
  const body = (
    <>
      <span className="ed-dot mt-1.5" />
      <span className="min-w-0">
        <span className="block">{item.title}</span>
        <span className="mt-1 inline-flex rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">{item.tag}</span>
        <span className="mt-1 block text-[11px] font-normal leading-snug text-slate-600">{item.description}</span>
      </span>
    </>
  )
  if (item.internal) return <Link to={item.href} className="ed-link !items-start">{body}</Link>
  return <a href={item.href} target="_blank" rel="noreferrer" className="ed-link !items-start">{body}</a>
}

export default function StrategyLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const active = STRATEGY_SECTIONS.find((item) => (
    item.href === '/strategy'
      ? pathname === '/strategy'
      : item.href === '/strategy/reddit'
        ? pathname === '/strategy/reddit' || pathname === '/strategy/reddit-2027'
        : pathname === item.href
  ))?.href || ''

  return (
    <div className="education-shell mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row">
      <aside className="strategy-nav education-nav w-full shrink-0 px-6 pt-6 lg:ml-6 lg:w-[320px] lg:px-0">
        <div className="mb-6">
          <p className="px-1 pb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">2027 Education Strategy</p>
          <p className="ed-kicker v3">Sections</p>
          <div className="ed-card v3">
            <p className="ed-card-title">Strategy</p>
            {STRATEGY_SECTIONS.map((item) => (
              <Link key={item.href} to={item.href} className={`ed-link ${active === item.href ? 'on' : ''}`}>
                <span className="ed-dot" />
                {item.title}
              </Link>
            ))}
          </div>
          <p className="ed-kicker v3 mt-4">Quick links</p>
          <div className="ed-card v3">
            <p className="ed-card-title">2027 assets</p>
            <p className="mb-2 text-[11px] leading-snug text-slate-600">Every 2027 idea and channel lives here</p>
            {STRATEGY_ASSETS.map((item) => <AssetLink key={item.href} item={item} />)}
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="px-6 pt-4 lg:hidden">
          <label className="sr-only" htmlFor="strategy-section-nav">Strategy sections</label>
          <select
            id="strategy-section-nav"
            className="h-10 w-full rounded-lg border px-3 text-sm"
            value={active || '/strategy'}
            onChange={(event) => navigate(event.target.value)}
          >
            {STRATEGY_SECTIONS.map((item) => (
              <option key={item.href} value={item.href}>{item.title}</option>
            ))}
          </select>
        </div>
        <Suspense fallback={<p className="px-6 py-6 text-sm text-slate-500">Loading…</p>}>
          <div key={pathname} className="animate-slide-in-right">
            <Outlet />
          </div>
        </Suspense>
      </div>
    </div>
  )
}
