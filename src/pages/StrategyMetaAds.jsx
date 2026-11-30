import { Link } from 'react-router-dom'
import { Megaphone, Target, Users, Video, Zap } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import './education.css'

const RULES = [
  { n: '1', title: 'Launch 5 to 10 truly different ad concepts', body: 'Vary the angle, who is on camera, and the format. Ten versions of one ad get flagged “Creative limited.”', icon: Megaphone, tone: 'bg-orange-50 text-brand-orange' },
  { n: '2', title: 'Name the exact buyer in the first seconds', body: 'For example: “For private school admissions directors” or “For dads who feel stretched thin.”', icon: Target, tone: 'bg-blue-50 text-[#1644ED]' },
  { n: '3', title: 'Send leads to Meta from the server', body: 'Use the Conversions API with hashed email and phone. Meta says this lowers cost per result about 13%.', icon: Zap, tone: 'bg-emerald-50 text-emerald-700' },
  { n: '4', title: 'Optimize for the real goal', body: 'Booked call or qualified lead, not clicks. Aim for about 50 conversions per ad set per week, so merge small ad sets.', icon: Target, tone: 'bg-violet-50 text-violet-700' },
  { n: '5', title: 'Upload best customers', body: 'Use them as a starting audience. Refresh the list monthly.', icon: Users, tone: 'bg-amber-50 text-amber-800' },
]

const BRAND_EXAMPLES = [
  { hook: 'For enrollment directors: $26.46 per lead.', who: 'Justin, naming private school admissions directors', format: 'Vertical video', cta: 'Book a consultation', event: 'Booked call' },
  { hook: 'For charter school marketing directors: 1,500+ leads a month.', who: 'Justin', format: 'Vertical video', cta: 'Get the School Enrollment playbook', event: 'playbook_download' },
  { hook: 'For private school admissions directors: 118x return on ad spend.', who: 'Justin', format: 'Vertical video', cta: 'Book a consultation', event: 'Booked call' },
  { hook: 'For senior living marketers: 3,550 leads every 30 days.', who: 'Justin', format: 'Vertical video', cta: 'Get the Senior Living Move-In playbook', event: 'playbook_download' },
  { hook: 'For non-tech buyers: 120x return on ad spend.', who: 'Justin', format: 'Vertical video', cta: 'Get the general marketing playbook', event: 'playbook_download' },
]

const FOCUS_EXAMPLES = [
  { hook: 'For dads who feel stretched thin.', who: 'Justin, in the first 3 seconds', format: 'Vertical video', cta: 'Start the Life Audit', event: 'Life Audit signup' },
  { hook: 'For Christian men who want a clearer next step.', who: 'A pastor, from his own handle', format: 'Creator partnership, vertical video', cta: 'Start the Life Audit', event: 'Life Audit signup' },
  { hook: 'For dads leading at home and at work.', who: 'Justin', format: 'Vertical video', cta: 'Start the Life Audit', event: 'Life Audit signup' },
  { hook: 'For men who trust this creator.', who: 'A Christian creator, from that creator’s handle', format: 'Creator partnership, vertical video', cta: 'Start the Life Audit', event: 'Life Audit signup' },
  { hook: 'For men in your church who feel stretched thin.', who: 'A pastor on camera', format: 'Vertical video', cta: 'Start the Life Audit', event: 'Life Audit signup' },
]

const WEEKS = [
  { week: 'Week 1', title: 'Launch', body: 'Put 5 to 10 concepts live. Change one variable only: hook, person on camera, format, or offer.' },
  { week: 'Week 2', title: 'Let it run', body: 'Keep each concept about 7 days, or until about 50 conversions in that ad set.' },
  { week: 'Week 3', title: 'Judge', body: 'Brandastic: cost per qualified lead. Focus Formula: cost per Life Audit signup. Not click-through rate.' },
  { week: 'Week 4', title: 'Iterate', body: 'Turn off losers. Make the next round from the winners. Use Meta’s A/B test tool or Advantage+ creative testing.' },
]

const STEPS = [
  'Draft 5 to 10 ad concepts per business.',
  'Set up the Conversions API.',
  'Upload customer lists.',
  'Set the conversion events.',
]

function RuleCard({ rule }) {
  const Icon = rule.icon
  return (
    <article className="flex h-full flex-col rounded-xl border bg-card p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${rule.tone}`}><Icon className="h-4 w-4" /></span>
        <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Both businesses · {rule.n}</span>
      </div>
      <h2 className="font-semibold text-slate-900">{rule.title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{rule.body}</p>
    </article>
  )
}

function ExampleCard({ item }) {
  return (
    <article className="flex h-full flex-col rounded-xl border bg-card p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">Draft concept</p>
      <h3 className="mt-2 font-semibold text-slate-900">{item.hook}</h3>
      <dl className="mt-3 space-y-2 text-sm text-slate-600">
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">On camera</dt><dd>{item.who}</dd></div>
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Format</dt><dd>{item.format}</dd></div>
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">CTA</dt><dd>{item.cta}</dd></div>
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Conversion event</dt><dd>{item.event}</dd></div>
      </dl>
    </article>
  )
}

export default function StrategyMetaAds() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">
          Strategy 2027
        </Link>
        <div className="mt-4">
          <PageHeader
            title="2027 Meta Ads Playbook"
            description="Brandastic and Focus Formula. Creative picks the audience."
          />
        </div>
        <p className="max-w-2xl text-sm text-slate-500">
          Based on Ira Bukht’s Meta ads guide on X (
          <a href="https://x.com/irabukht/status/2127365021399437774" target="_blank" rel="noreferrer" className="font-medium text-brand-orange hover:underline">x.com/irabukht</a>
          ), adapted for Brandastic and Focus Formula.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Concepts</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">5–10</p>
            <p className="mt-1 text-xs text-slate-600">Truly different, per launch</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Per ad set</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">~50</p>
            <p className="mt-1 text-xs text-slate-600">Conversions a week before you judge</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Server leads</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">~13%</p>
            <p className="mt-1 text-xs text-slate-600">Meta says cost per result drops about this much</p>
          </article>
        </div>

        <div className="mt-6 rounded-xl bg-[#1644ED] p-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wide text-white/70">Big idea</p>
          <p className="mt-1 text-xl font-semibold">On Meta now, the ad creative picks the audience.</p>
          <p className="mt-2 text-sm text-white/80">Rely on lots of clearly different creative, not interest targeting.</p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {RULES.map((rule) => <RuleCard key={rule.n} rule={rule} />)}
        </div>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Brandastic</p>
          <h2 className="mt-1 text-lg font-semibold">Playbook downloads and long-running competitor ads</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Use playbook downloads — the GA4 event playbook_download from the School Enrollment, Senior Living Move-In, and general marketing playbooks — as a conversion signal alongside consultations.</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">Study competitor ads that have run 30+ days. Those are the likely winners.</p>
          <p className="mt-3 text-sm">
            <Link to="/competitor-ads" className="font-semibold text-[#1644ED] hover:underline">Ads already pulled for saved competitors</Link>
            <span className="text-slate-400"> · </span>
            <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noreferrer" className="font-semibold text-[#1644ED] hover:underline">Meta Ad Library search</a>
          </p>
        </section>

        <section className="mt-4 rounded-xl border bg-card p-6">
          <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700">Focus Formula</p>
          <h2 className="mt-1 text-lg font-semibold">Creator handles, Justin on camera, Life Audit</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
            <li>Creator partnership ads run from trusted Christian creators’ and pastors’ handles. Meta’s fastest-growing format.</li>
            <li>Vertical video first, with Justin on camera naming who it’s for in the first 3 seconds.</li>
            <li>Optimize for Life Audit signups, not page views.</li>
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">Example ads</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Draft concepts only. Brandastic lines use the published case results. Focus Formula lines do not add a result number.</p>
          <h3 className="mt-6 text-sm font-semibold text-slate-900">Brandastic · education and senior living buyers</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {BRAND_EXAMPLES.map((item) => <ExampleCard key={item.hook} item={item} />)}
          </div>
          <h3 className="mt-6 text-sm font-semibold text-slate-900">Focus Formula · dads and Christian men</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {FOCUS_EXAMPLES.map((item) => <ExampleCard key={item.hook} item={item} />)}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">A/B testing plan</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">One variable at a time. Judge the real signup or lead, not the click.</p>
          <ol className="mt-4 grid gap-3 md:grid-cols-4">
            {WEEKS.map((step, index) => (
              <li key={step.week} className="rounded-xl border bg-card p-4">
                <span className={`mb-3 block h-1.5 rounded-full ${index === 0 ? 'bg-brand-orange' : index === 1 ? 'bg-[#1644ED]' : index === 2 ? 'bg-violet-600' : 'bg-emerald-600'}`} />
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{step.week}</p>
                <p className="mt-1 font-semibold text-slate-900">{step.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <div className="mb-3 flex items-center gap-2 text-brand-orange"><Video className="h-4 w-4" /><h2 className="font-semibold text-slate-900">Next steps</h2></div>
          <ul className="space-y-2">
            {STEPS.map((step) => (
              <li key={step} className="flex items-start gap-2 text-sm text-slate-700">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-orange" />
                {step}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
