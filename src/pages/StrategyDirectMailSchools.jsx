import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const COVER_LINES = [
  'Prepared for {{school_name}}',
  'A note from a private-school dad.',
  'Open for something I’ve learned about how families choose a school.',
  'Justin photo, with “President and Founder, Brandastic”',
  'Free School Enrollment Marketing Playbook at brandastic.com/edu',
  'Faint gray one-line “Schools we’ve worked with” logo row: CalOPS, USC, UC Irvine, Marshall B. Ketchum University, Vanguard University, Heart Christian Academy',
]

const STATS = [
  { value: '1,500+', label: 'leads a month' },
  { value: 'About 500', label: 'students enrolled a month' },
  { value: '118x', label: 'ROAS' },
  { value: '7%+', label: 'enrollment over target' },
]

const COSTS = [
  { item: 'Standard color letter with cover page', amount: 'About $1.20 each' },
  { item: 'First Class color letter with cover page', amount: 'About $1.43 each' },
  { item: 'Address verification', amount: '$0.05 each' },
  { item: 'Free cancel window', amount: '4 hours after the order' },
]

const TOP_MESSAGES = [
  {
    id: 'S001',
    title: 'Personal dad story',
    score: '9.2/10',
    opening: 'I’m Justin, and my three daughters attend private school. My wife works as a student aide at a private school, too, so school life comes up at our dinner table every day.',
    cta: 'Scan the QR code or visit brandastic.com/edu to download your free School Enrollment Marketing Playbook.',
    scores: 'Open likelihood 8 · Relevance 9 · Credibility 9 · Clarity 10 · Not generic spam 10',
  },
  {
    id: 'S023',
    title: 'Enrollment competition',
    score: '9.0/10',
    opening: 'If {{school_name}} is hoping to connect with more families, it’s worth remembering that parents are often comparing several schools at once.',
    cta: 'Scan the QR code or visit brandastic.com/edu to download your free School Enrollment Marketing Playbook.',
    scores: 'Open likelihood 8 · Relevance 9 · Credibility 9 · Clarity 10 · Not generic spam 9',
  },
  {
    id: 'S083',
    title: 'Fall-enrollment timing',
    score: '9.0/10',
    opening: 'As {{school_name}} plans for fall enrollment, I wanted to offer a parent’s perspective. I’m Justin Nassie, founder of Brandastic, and my three daughters attend private school.',
    cta: 'Download the free School Enrollment Marketing Playbook at brandastic.com/edu and share it with your enrollment team at {{school_name}}.',
    scores: 'Open likelihood 8 · Relevance 9 · Credibility 9 · Clarity 10 · Not generic spam 9',
  },
]

const ALTERNATE_COVERS = [
  {
    id: 'B',
    src: '/strategy/direct-mail/cover-b.png',
    title: 'Cover B',
    hook: 'Why do families choose the school down the street?',
  },
  {
    id: 'C',
    src: '/strategy/direct-mail/cover-c.png',
    title: 'Cover C',
    hook: 'Your free School Enrollment Marketing Playbook is inside.',
  },
  {
    id: 'D',
    src: '/strategy/direct-mail/cover-d.png',
    title: 'Cover D',
    hook: 'Prepared for Your School. Personal and confidential — a note from Justin Nassie.',
  },
]

const NEXT_STEPS = [
  'Add a {{salutation}} merge field so the letter can greet the named person.',
  'Pick the school list.',
  'Split test 100 letters per version × 3 versions (about $359), with separate tracking URLs (?v=a, ?v=b, ?v=c). That requires updating the /edu redirect so the v parameter is kept.',
  'Measure visits, playbook downloads, and audit requests per version.',
  'Justin approves before any school send.',
]

export default function StrategyDirectMailSchools() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader
            title="School direct-mail letter"
            description="A personalized 2-page letter for heads of school. Documented for future plans."
          />
        </div>

        <p className="max-w-2xl rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-slate-700">
          Approved Dec 28, 2026 by Justin. Test copy mailed to Justin Dec 28, 2026. No school send yet.
        </p>

        <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium" aria-label="On this page">
          <a href="#what-it-is" className="text-brand-orange hover:underline">What it is</a>
          <a href="#cover-a" className="text-brand-orange hover:underline">Cover A</a>
          <a href="#letter" className="text-brand-orange hover:underline">Letter</a>
          <a href="#cost" className="text-brand-orange hover:underline">Cost</a>
          <a href="#message-testing" className="text-brand-orange hover:underline">Message testing</a>
          <a href="#next-steps" className="text-brand-orange hover:underline">Next steps</a>
        </nav>

        <section id="what-it-is" className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">What it is</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            A personalized 2-page letter mailed via Monid, which mails through Lob. Color, tri-folded into a #10 double-window envelope. Only the addresses show through the windows. Page 1 is a branded cover. Page 2 is the letter.
          </p>
        </section>

        <section id="cover-a" className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Approved cover: Cover A</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Cover A keeps stats off the front, so the cover opens a curiosity gap. The proof below is the test copy prepared for Heart Christian Academy.
          </p>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-700">
            {COVER_LINES.map((line) => (
              <li key={line} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <figure className="mt-4 overflow-hidden rounded-2xl border bg-white">
            <img
              src="/strategy/direct-mail/cover-a-approved.png"
              alt="Approved Cover A proof: A note from a private-school dad, prepared for Heart Christian Academy"
              className="mx-auto w-full max-w-xl object-contain"
            />
            <figcaption className="border-t px-4 py-3 text-sm text-slate-600">
              Approved Cover A. Test proof mailed to Justin on Dec 28, 2026.
            </figcaption>
          </figure>

          <h3 className="mt-8 text-base font-semibold text-slate-900">Alternate covers</h3>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">B, C, and D were reviewed. Cover A is the approved cover.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {ALTERNATE_COVERS.map((cover) => (
              <figure key={cover.id} className="overflow-hidden rounded-xl border bg-white">
                <img src={cover.src} alt={`${cover.title}: ${cover.hook}`} className="w-full object-contain" />
                <figcaption className="border-t px-3 py-2 text-xs leading-5 text-slate-600">
                  <span className="font-semibold text-slate-900">{cover.title}.</span> {cover.hook}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="letter" className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">The letter</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            The letter opens with Justin’s dad story: three daughters in private school, and his wife is a student aide. It then shows a labeled CalOPS results strip and a quote from the superintendent.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {STATS.map((stat) => (
              <article key={stat.label} className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">CalOPS</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">{stat.value}</p>
                <p className="mt-1 text-xs text-slate-600">{stat.label}</p>
              </article>
            ))}
          </div>
          <blockquote className="mt-4 rounded-xl border bg-card p-5">
            <p className="text-base font-medium text-slate-900">“We are extremely happy with the working relationship.”</p>
            <footer className="mt-2 text-sm text-slate-600">Richard Savage, Ed.D., Superintendent, California Online Public Schools</footer>
          </blockquote>
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
            <p>
              Offer: a free School Enrollment Marketing Playbook, or a free enrollment audit. “Free consultation, no obligation.”
            </p>
            <p>
              The letter includes a QR code and brandastic.com/edu. That address 301-redirects to /school-marketing-agency/ with utm_source=direct_mail, utm_medium=letter, and utm_campaign=k12_mail_test.
            </p>
            <p>
              P.S. The playbook is free. No call required.
            </p>
          </div>
          <figure className="mt-4 overflow-hidden rounded-2xl border bg-white">
            <img
              src="/strategy/direct-mail/letter-proof.png"
              alt="Letter proof mailed to Justin, with the dad-story opening, CalOPS results, quote, QR code, and playbook offer"
              className="mx-auto w-full max-w-xl object-contain"
            />
            <figcaption className="border-t px-4 py-3 text-sm text-slate-600">
              Letter proof. The test copy was addressed to Justin at Heart Christian Academy.
            </figcaption>
          </figure>
        </section>

        <section id="cost" className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Cost</h2>
          <p className="mt-2 text-sm text-slate-500">Mail cost through Monid / Lob. Each figure is labeled.</p>
          <div className="mt-4 overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Item</th>
                  <th className="px-3 py-2 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {COSTS.map((row) => (
                  <tr key={row.item} className="border-t">
                    <td className="px-3 py-2 text-slate-700">{row.item}</td>
                    <td className="px-3 py-2 font-medium text-slate-900">{row.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="message-testing" className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Message testing</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            About 100 combinations were scored. These scores are an expert estimate, not response rates. No customer testing has taken place. The top 3 all use Cover A.
          </p>
          <div className="mt-4 grid gap-3">
            {TOP_MESSAGES.map((item) => (
              <article key={item.id} className="rounded-xl border bg-card p-5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">{item.id}</p>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-sm font-semibold text-slate-900">{item.score}</p>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.opening}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.cta}</p>
                <p className="mt-2 text-xs text-slate-500">{item.scores}</p>
              </article>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Rubric, each scored 1 to 10: open likelihood, relevance to a head of school, credibility, clarity of the next step, and how little it sounds like generic agency spam. The overall score is the equal-weighted average.
          </p>
        </section>

        <section id="next-steps" className="mt-8 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold text-slate-900">Next steps</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
            {NEXT_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-slate-600">
            Planned tracking URLs: brandastic.com/edu?v=a for S001, ?v=b for S023, and ?v=c for S083. Standard mail takes about 7–21 business days, so results need several weeks after delivery.
          </p>
        </section>
      </div>
    </div>
  )
}
