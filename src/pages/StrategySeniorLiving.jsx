import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const WHO = [
  { title: 'Assisted living', body: 'Communities that help with daily living and want more tours that become move-ins.' },
  { title: 'Memory care', body: 'Operators whose families are choosing a memory care community, often under time pressure.' },
  { title: 'Independent living / CCRC', body: 'Independent living and continuing care communities, where the stay can last for years.' },
  { title: 'Multi-community operators', body: 'Groups that run more than one community and need one view across them.' },
]

const CHANNELS = [
  { name: 'Google Ads', state: 'Live post', href: 'https://brandastic.com/blog/google-ads-for-senior-living/' },
  { name: 'Meta', state: 'Live post', href: 'https://brandastic.com/blog/facebook-ads-for-assisted-living/' },
  { name: 'SEO / AI search', state: 'Live posts', href: 'https://brandastic.com/blog/senior-living-marketing-strategies/' },
  { name: 'Reddit listening', state: 'On the strategy page', href: '/strategy/reddit' },
  { name: 'TikTok', state: 'Live post', href: 'https://brandastic.com/blog/tiktok-for-senior-living/' },
  { name: 'Snapchat', state: 'Live post', href: 'https://brandastic.com/blog/snapchat-ads-for-senior-living/' },
  { name: 'LinkedIn', state: 'Live post', href: 'https://brandastic.com/blog/linkedin-ads-for-senior-living/' },
]

const POSTS = [
  { href: 'https://brandastic.com/blog/senior-living-crm/', title: 'Senior Living CRM: 10 Platforms Compared' },
  { href: 'https://brandastic.com/blog/google-ads-for-senior-living/', title: 'Google Ads for senior living: a practical guide for operators' },
  { href: 'https://brandastic.com/blog/facebook-ads-for-assisted-living/', title: 'Facebook ads for assisted living: what works under Meta’s housing rules' },
  { href: 'https://brandastic.com/blog/senior-living-marketing-strategies/', title: 'Senior living marketing: the channels that drive tours and move-ins' },
  { href: 'https://brandastic.com/blog/best-senior-living-marketing-agencies/', title: 'Best Senior Living Marketing Agencies in 2027 (and How to Compare Them)' },
  { href: 'https://brandastic.com/blog/senior-living-lead-generation/', title: 'Senior living lead generation: turning inquiries into tours' },
  { href: 'https://brandastic.com/blog/tiktok-for-senior-living/', title: 'TikTok for senior living: how communities reach families and hire staff' },
  { href: 'https://brandastic.com/blog/snapchat-ads-for-senior-living/', title: 'Snapchat ads for senior living: where they fit and where they don\'t' },
  { href: 'https://brandastic.com/blog/linkedin-ads-for-senior-living/', title: 'LinkedIn ads for senior living: referral partners, hiring and family reach' },
]

const STEPS = [
  { id: 'hub', date: 'Dec 1, 2026', owner: 'Justin', task: 'Keep this page as the 2027 home for the senior living vertical. The posts above are live.' },
  { id: 'coming', date: 'Dec 1, 2026', owner: 'Brandastic team', task: 'TikTok, Snapchat, and LinkedIn senior living posts are published and linked above.' },
  { id: 'offer', date: 'Dec 1, 2026', owner: 'Justin', task: 'Use the Move-ins offer on the Seats Filled page when a community asks what we sell.' },
  { id: 'email', date: 'Date TBD', owner: 'Justin', task: 'Decide when cold email to executive directors and marketing directors starts. Send limits stay TBD.' },
  { id: 'price', date: 'Date TBD', owner: 'Justin', task: 'Senior living price: TBD. Do not put a fee on this page until it is set.' },
]

function Checklist({ rows }) {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem('brandastic-senior-living-2027') || '{}') } catch { return {} }
  })
  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try { localStorage.setItem('brandastic-senior-living-2027', JSON.stringify(next)) } catch { /* checkbox still flips this visit */ }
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

export default function StrategySeniorLiving() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader title="Senior Living 2027" description="Operators who need move-ins. Assisted living, memory care, independent living, and groups with more than one community." />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Who</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">Operators</p>
            <p className="mt-1 text-xs text-slate-600">Not families in the ad. The person who runs the community.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">The result</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">Move-ins</p>
            <p className="mt-1 text-xs text-slate-600">Tours matter. A filled unit is the result. No target count on this page.</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Live posts</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">9</p>
            <p className="mt-1 text-xs text-slate-600">On brandastic.com, including TikTok, Snapchat, and LinkedIn.</p>
          </article>
        </div>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Who we talk to</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {WHO.map((item) => (
              <article key={item.title} className="rounded-xl border bg-card p-4">
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Channel mix</h2>
          <p className="mt-1 text-sm text-slate-500">Spend by channel is TBD. This is the set, not a budget.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CHANNELS.map((item) => (
              <article key={item.name} className={`rounded-xl border p-4 ${item.href ? 'border-emerald-200 bg-emerald-50' : 'border-dashed border-slate-300 bg-white'}`}>
                <p className="font-semibold text-slate-900">{item.name}</p>
                <p className={`mt-1 text-xs font-bold uppercase tracking-wide ${item.href ? 'text-emerald-700' : 'text-amber-800'}`}>{item.state}</p>
                {item.href ? (
                  item.href.startsWith('/')
                    ? <Link to={item.href} className="mt-2 inline-block text-sm font-semibold text-[#1644ED] hover:underline">Open the plan</Link>
                    : <a href={item.href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-[#1644ED] hover:underline">Read the post</a>
                ) : <p className="mt-2 text-sm text-slate-500">Link TBD</p>}
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Senior living content hub</h2>
          <p className="mt-1 text-sm text-slate-500">These posts are live. Titles are the ones on brandastic.com.</p>
          <ul className="mt-3 space-y-2">
            {POSTS.map((post) => (
              <li key={post.href} className="rounded-xl border bg-card p-4">
                <a href={post.href} target="_blank" rel="noreferrer" className="font-semibold text-[#1644ED] hover:underline">{post.title}</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 grid gap-3 md:grid-cols-2">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">The offer</p>
            <h3 className="mt-1 text-lg font-semibold">Move-ins</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">The senior living version of Seats Filled. Empty units, with a report that shows which ads produced move-ins. Price on that page is still TBD.</p>
            <Link to="/strategy/seats-filled-offer-2027" className="mt-3 inline-flex rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white">Open the Move-ins offer</Link>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Outreach</p>
            <h3 className="mt-1 text-lg font-semibold">Cold email</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">Executive directors and marketing directors at communities with empty units. First email has no pitch. Send limits are still TBD.</p>
            <Link to="/strategy/cold-email-2027" className="mt-3 inline-flex rounded-full bg-[#1644ED] px-4 py-2 text-sm font-semibold text-white">Open the cold email playbook</Link>
          </article>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Next steps</h2>
          <p className="mt-1 text-sm text-slate-500">Anything not decided is marked TBD. No client results or fees are on this page.</p>
          <Checklist rows={STEPS} />
        </section>
      </div>
    </div>
  )
}
