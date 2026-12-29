import { Link } from 'react-router-dom'
import { Compass, ExternalLink, Target, TrendingUp } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { schoolHeadline } from '../lib/schoolVerticalsData'
import { formatCount } from '../lib/schoolVerticals'

const PILLARS = [
  {
    title: 'Focus',
    body: 'Enrollment directors at private and public charter K–12. Families who need to find the school. Not district public. Not one-off projects.',
  },
  {
    title: 'Growth',
    body: 'Bring in education retainers on a 6 / 10 / 13 / 18 school ramp. About $7.5K/mo each. Land at $3.5M by 2030.',
  },
  {
    title: 'Keep',
    body: 'Assume 15% leave each year. 40 active schools by 2030. Lifetime retainers, not churn-and-burn.',
  },
]

const MOVES = [
  'Sell to enrollment directors, heads of school, and marketing directors at private + charter schools',
  'Add schools so 2030 is 40 active and $3.5M in agency fees',
  'Keep CalOPS + Heart Christian as the base while new education retainers stack',
  'Holistic presence so families can find the school — search and ads that become applications',
  'Score Card + pipeline: a closed school deal shows up in Financials by channel',
]

export default function Strategy() {
  return (
    <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
      <PageHeader
        title="Strategy 2027"
        description="Rally cry: Focused. Growth. · 2027"
        actions={
          <a
            href="https://www.canva.com/design/DAHZ5LVC-QE/xPHtKLBkD24OUfGIlI_3UA/edit"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-orange hover:underline"
          >
            Strategy deck <ExternalLink className="h-3.5 w-3.5" />
          </a>
        }
      />
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Built around education clients. Overall we want to be at <span className="font-semibold text-foreground">$3.5 million by 2030</span>.
      </p>
      <a
        href="https://www.canva.com/design/DAHZ5LVC-QE/xPHtKLBkD24OUfGIlI_3UA/edit"
        target="_blank"
        rel="noreferrer"
        className="mt-6 block overflow-hidden rounded-xl border bg-card shadow-sm hover:opacity-95"
      >
        <img
          src="/education-gtm-2027.jpg"
          alt="Education Go-To-Market Strategy 2027"
          className="w-full object-cover"
        />
      </a>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PILLARS.map((p) => (
          <div key={p.title} className="rounded-xl border bg-card p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-orange/15 text-brand-orange">
              {p.title === 'Focus' ? <Target className="h-4 w-4" /> : p.title === 'Growth' ? <TrendingUp className="h-4 w-4" /> : <Compass className="h-4 w-4" />}
            </div>
            <h2 className="font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="font-semibold">40 schools by 2030</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Strategic direction: education retainers. Same people as{' '}
          <Link to="/ideal-target-client" className="font-medium text-brand-orange hover:underline">Target Client(s)</Link>
          — enrollment directors at private and public charter K–12.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Assumption: a ramp of 6, 10, 13, 18 new schools a year at about $7.5K/mo each, with 15% of schools leaving each year.
        </p>
        <div className="mt-4 rounded-xl bg-[#1644ED] p-4 text-white">
          <p className="font-semibold">Goal: $3.5M by 2030</p>
          <p className="text-sm text-white/80">40 education retainers × about $90K/year; excludes media. More than today’s $1.44M recurring book. Ramp math below is ~$3.6M — we hold the company target at $3.5M.</p>
        </div>
        <div className="mt-4 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-3 py-2">Year</th>
                <th className="px-3 py-2">New schools signed</th>
                <th className="px-3 py-2">Active after 15% churn</th>
                <th className="px-3 py-2">New annual revenue</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t"><td className="px-3 py-2">Today</td><td className="px-3 py-2">—</td><td className="px-3 py-2">2 current</td><td className="px-3 py-2">$315K/yr (CalOPS + Heart Christian)</td></tr>
              <tr className="border-t"><td className="px-3 py-2">2027</td><td className="px-3 py-2">6</td><td className="px-3 py-2">6</td><td className="px-3 py-2">~$540K</td></tr>
              <tr className="border-t"><td className="px-3 py-2">2028</td><td className="px-3 py-2">10</td><td className="px-3 py-2">15</td><td className="px-3 py-2">~$1.35M</td></tr>
              <tr className="border-t"><td className="px-3 py-2">2029</td><td className="px-3 py-2">13</td><td className="px-3 py-2">26</td><td className="px-3 py-2">~$2.34M</td></tr>
              <tr className="border-t bg-orange-50"><td className="px-3 py-2 font-semibold">2030</td><td className="px-3 py-2 font-semibold">18</td><td className="px-3 py-2 font-semibold">40</td><td className="px-3 py-2 font-semibold">~$3.6M</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">47 schools signed, about 40 still active by 2030 after churn. Plus $315K/yr from current schools.</p>
      </div>
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="font-semibold">What we run</h2>
        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
          {MOVES.map((m) => (
            <li key={m} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </div>
      <section id="school-verticals" className="mt-8" aria-labelledby="school-verticals-heading">
        <h2 id="school-verticals-heading" className="font-semibold">School Verticals</h2>
        <p className="mt-2 text-sm text-muted-foreground">For Justin and Maxwell to review.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Private schools</p>
            <p className="mt-1 text-2xl font-semibold">{formatCount(schoolHeadline.privateSchools)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Private 2-year and less-than-2-year Title IV schools.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Students</p>
            <p className="mt-1 text-2xl font-semibold">~819K</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatCount(schoolHeadline.students)} students, 12-month unduplicated, 2023–24.</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">For-profit</p>
            <p className="mt-1 text-2xl font-semibold">{formatCount(schoolHeadline.forProfitSchools)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatCount(schoolHeadline.forProfitStudents)} students in those for-profit schools.</p>
          </article>
          <article className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700">Health schools</p>
            <p className="mt-1 text-2xl font-semibold">{formatCount(schoolHeadline.healthSchools)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatCount(schoolHeadline.healthPrivate)} private ({formatCount(schoolHeadline.healthNonprofit)} nonprofit, {formatCount(schoolHeadline.healthForProfit)} for-profit).</p>
          </article>
        </div>
        <Link to="/strategy/school-verticals" className="mt-4 flex flex-col gap-3 rounded-xl border bg-card p-5 hover:border-brand-orange/40 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Research</span>
            <span className="mt-1 block font-semibold">School verticals</span>
            <span className="mt-1 block text-sm text-muted-foreground">For-profit credentials by vertical, ad spend with sources, and the full table.</span>
          </span>
          <span className="inline-flex shrink-0 rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white">Open the research</span>
        </Link>
      </section>
      <section id="direct-mail-schools" className="mt-8" aria-labelledby="direct-mail-schools-heading">
        <h2 id="direct-mail-schools-heading" className="font-semibold">School direct-mail letter</h2>
        <p className="mt-2 text-sm text-muted-foreground">Approved Dec 28, 2026. Test copy mailed to Justin the same day. No school send yet.</p>
        <Link to="/strategy/direct-mail-schools" className="mt-4 flex flex-col gap-3 rounded-xl border bg-card p-5 hover:border-brand-orange/40 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Direct mail</span>
            <span className="mt-1 block font-semibold">School direct-mail letter</span>
            <span className="mt-1 block text-sm text-muted-foreground">Cover A, the letter, costs, message scores, and the split-test plan.</span>
          </span>
          <span className="inline-flex shrink-0 rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white">Open the letter</span>
        </Link>
      </section>
      <section id="education-ads" className="mt-8" aria-labelledby="education-ads-heading">
        <h2 id="education-ads-heading" className="font-semibold">Education Ads</h2>
        <p className="mt-2 text-sm text-muted-foreground">Ready, not yet running. Brandastic’s Meta ad account still needs connecting.</p>
        <Link to="/strategy/education-ads" className="mt-4 flex flex-col gap-3 rounded-xl border bg-card p-5 hover:border-brand-orange/40 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Paid social</span>
            <span className="mt-1 block font-semibold">Education Ads</span>
            <span className="mt-1 block text-sm text-muted-foreground">E1, E2, and the CalOPS testimonial, each in Feed and Stories.</span>
          </span>
          <span className="inline-flex shrink-0 rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white">Open the ads</span>
        </Link>
      </section>
      <Link to="/company/2027-goals" className="mt-8 inline-block text-sm font-medium text-brand-orange hover:underline">
        Brandastic top goals 2027
      </Link>
    </div>
  )
}
