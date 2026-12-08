import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { findTotal, findVertical, forProfitCredentialBars, grandTotals, schoolHeadline, tradeVerticals } from '../lib/schoolVerticalsData'
import { SPEND_COLORS, formatCount, isHealthRollup, linkParts, presentVertical } from '../lib/schoolVerticals'
import './education.css'

const PRIORITIES = [
  {
    n: '1',
    title: 'Allied health',
    body: 'Medical assisting, LPN/LVN, and imaging. Highest for-profit volume and ad spend, dense in Southern California (Stanbridge, Unitek, American Career College, Carrington). Adjacent to Brandastic medical and dental case studies.',
  },
  {
    n: '2',
    title: 'Skilled trades',
    body: 'HVAC, welding, electrical, and automotive. Biggest public-company spenders (UTI, Lincoln) plus private-equity chains opening campuses. KIA work is the bridge.',
  },
  {
    n: '3',
    title: 'Massage and integrative health',
    body: 'Mid-size owner-run chains that hire agencies (National Holistic Institute, SCU Health Sciences). Adjacent to the wellness case studies.',
  },
  {
    n: '4',
    title: 'Aviation',
    body: 'Aviation Institute of Maintenance and ATP. Few national operators, high tuition, high lead value.',
  },
]

const ADJACENT = [
  {
    title: 'Early childhood / preschool chains and franchises',
    body: 'Primrose, Goddard, KinderCare. Parent buyers, like private schools, and many locations that each need local marketing.',
  },
  {
    title: 'Tutoring and test prep franchises',
    body: 'Mathnasium, Kumon, Huntington. Many units, steady lead needs, franchise-level budgets.',
  },
  {
    title: 'Coding and career bootcamps, online certificates',
    body: 'Adult buyers, measured on cost per lead.',
  },
  {
    title: 'Licensing and continuing education',
    body: 'Real estate, insurance, CPA, and nursing CE.',
  },
  {
    title: 'Microschools and homeschool networks',
    body: 'Fast-growing, especially in school-choice states.',
  },
  {
    title: 'Arts, music, and language schools',
    body: 'Smaller budgets, and a lot of them.',
  },
]

const K12_DIFFERENCES = [
  'Adult career-changer buyer.',
  'Thousands of leads a year, measured by cost per lead and cost per start.',
  'Speed-to-lead: call or text within minutes.',
  'Year-round starts (monthly cohorts), so the budget stays on.',
  'Heavy compliance: Department of Education misrepresentation and incentive-compensation rules, FTC earnings claims, state boards and BPPE, TCPA consent.',
  'Channels: program-plus-city Google search and Performance Max, Meta and TikTok lead forms, YouTube and CTV, per-campus local SEO, and reviews.',
]

const COLUMNS = [
  { key: 'program', label: 'Program' },
  { key: 'cip', label: 'CIP code' },
  { key: 'compForprofit', label: 'Credentials awarded per year (for-profit schools)', numeric: true },
  { key: 'marketingSpend', label: 'Ad-spend rating' },
  { key: 'why', label: 'Why it matters' },
]

const SPEND_FILTERS = ['All', 'Strong', 'Medium', 'Weak-Medium', 'Weak']

const HYGIENE_SECTORS = [
  { label: 'Public 2-year', value: '156' },
  { label: 'Public 4-year', value: '124' },
  { label: 'Nonprofit', value: '22' },
  { label: 'For-profit', value: '32' },
]

const ASSISTING_OPERATORS = [
  { name: 'UEI College', campuses: '16', awards: '~1,480', hygiene: '—' },
  { name: 'Concorde', campuses: '17', awards: '~1,320', hygiene: '+11 hygiene' },
  { name: 'Carrington', campuses: '13', awards: '~790', hygiene: '+4 hygiene' },
  { name: 'Pima Medical', campuses: '15', awards: '~660', hygiene: '—' },
  { name: 'Fortis', campuses: '24', awards: '~600', hygiene: '—' },
  { name: 'Ross Medical', campuses: '32', awards: '~420', hygiene: '—' },
  { name: 'American Career College', campuses: '3', awards: '~245', hygiene: '—' },
]

function LinkedText({ text }) {
  if (!text) return '—'
  return linkParts(text).map((part, index) => (
    part.type === 'link' ? (
      <a key={`${part.href}-${index}`} href={part.href} target="_blank" rel="noreferrer" className="font-medium text-[#1644ED] hover:underline break-all">
        {part.value}
      </a>
    ) : (
      <span key={`t-${index}`}>{part.value}</span>
    )
  ))
}

function SpendBadge({ spend }) {
  if (!spend) return <span className="text-slate-400">—</span>
  const tone = {
    Strong: 'bg-emerald-100 text-emerald-800',
    Medium: 'bg-blue-100 text-[#1644ED]',
    'Weak-Medium': 'bg-amber-100 text-amber-900',
    Weak: 'bg-slate-200 text-slate-600',
  }[spend] || 'bg-slate-100 text-slate-600'
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${tone}`}>{spend}</span>
}

function ChartProgram({ name }) {
  return String(name).split(/(\/|,|\(|\))/).map((bit, index) => {
    if (bit === '/' || bit === ',') return <span key={index}>{bit}<wbr /></span>
    if (bit === '(') return <span key={index}><wbr />{bit}</span>
    return bit
  })
}

function CountLine({ label, value }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="tabular-nums font-semibold text-slate-900">{formatCount(value)}</dd>
    </div>
  )
}

function Breakdown({ row }) {
  return (
    <details className="mt-2 text-sm text-slate-600">
      <summary className="cursor-pointer text-xs font-semibold text-[#1644ED]">Schools, totals, and sources</summary>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <dl className="grid grid-cols-2 gap-2">
          <CountLine label="Schools" value={row.instTotal} />
          <CountLine label="Public schools" value={row.instPublic} />
          <CountLine label="Nonprofit schools" value={row.instNonprofit} />
          <CountLine label="For-profit schools" value={row.instForprofit} />
        </dl>
        <dl className="grid grid-cols-2 gap-2">
          <CountLine label="All credentials / yr" value={row.completionsTotal} />
          <CountLine label="Public credentials" value={row.compPublic} />
          <CountLine label="Nonprofit credentials" value={row.compNonprofit} />
          <CountLine label="For-profit credentials" value={row.compForprofit} />
        </dl>
      </div>
      {row.metric ? <p className="mt-2 text-xs leading-5">{row.metric}</p> : null}
      {row.spendReason ? <p className="mt-2 text-xs leading-5"><span className="font-semibold text-slate-700">Full reason. </span>{row.spendReason}</p> : null}
      {row.exampleSchools ? <p className="mt-2 text-xs leading-5"><span className="font-semibold text-slate-700">Examples. </span><LinkedText text={row.exampleSchools} /></p> : null}
      {row.brandasticPriorWork ? <p className="mt-2 text-xs leading-5"><span className="font-semibold text-slate-700">Brandastic prior work. </span><LinkedText text={row.brandasticPriorWork} /></p> : null}
      {row.source ? <p className="mt-2 text-xs leading-5"><span className="font-semibold text-slate-700">Source. </span><LinkedText text={row.source} /></p> : null}
    </details>
  )
}

function ProgramName({ row }) {
  return (
    <span>
      {row.ideal ? <span className="text-brand-orange" aria-hidden="true">★ </span> : null}
      {row.ideal ? <span className="sr-only">Ideal fit. </span> : null}
      {row.program}
    </span>
  )
}

function compareValues(a, b, key, dir) {
  const left = a[key]
  const right = b[key]
  const leftEmpty = left == null || left === ''
  const rightEmpty = right == null || right === ''
  if (leftEmpty && rightEmpty) return 0
  if (leftEmpty) return 1
  if (rightEmpty) return -1
  const delta = typeof left === 'number' && typeof right === 'number'
    ? left - right
    : String(left).localeCompare(String(right), 'en', { numeric: true, sensitivity: 'base' })
  return dir === 'asc' ? delta : -delta
}

export default function StrategySchoolVerticals() {
  const headline = schoolHeadline
  const hygiene = findVertical('Dental hygiene')
  const assisting = findVertical('Dental assisting')
  const publicColleges = findTotal('Public 2-yr')
  const cdl = findVertical('CDL training')
  const [sort, setSort] = useState({ key: 'compForprofit', dir: 'desc' })
  const [spend, setSpend] = useState('All')

  const maxCredentials = forProfitCredentialBars[0]?.compForprofit || 1
  const rows = useMemo(() => {
    const filtered = tradeVerticals
      .filter((row) => spend === 'All' || row.marketingSpend === spend)
      .map(presentVertical)
    return filtered.slice().sort((a, b) => compareValues(a, b, sort.key, sort.dir))
  }, [sort, spend])

  const toggleSort = (key) => {
    setSort((current) => (
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: COLUMNS.find((column) => column.key === key)?.numeric ? 'desc' : 'asc' }
    ))
  }

  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader
            title="School Verticals"
            description="Trade schools and career colleges. IPEDS 2023–24, Title IV institutions, unless a row names another source."
          />
        </div>
        <p className="max-w-2xl rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-slate-700">
          For Justin and Maxwell to review. Internal research. No trade-school or career-college clients yet.
        </p>

        <nav className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium" aria-label="On this page">
          <a href="#school-vertical-chart" className="text-brand-orange hover:underline">Chart</a>
          <a href="#school-vertical-spend" className="text-brand-orange hover:underline">Ad spend</a>
          <a href="#school-vertical-priorities" className="text-brand-orange hover:underline">Priorities</a>
          <a href="#school-vertical-dental" className="text-brand-orange hover:underline">Dental</a>
          <a href="#school-vertical-table" className="text-brand-orange hover:underline">Full table</a>
        </nav>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Private schools</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCount(headline.privateSchools)}</p>
            <p className="mt-1 text-xs text-slate-600">Private 2-year and less-than-2-year Title IV schools.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Students</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">~819K</p>
            <p className="mt-1 text-xs text-slate-600">{formatCount(headline.students)} students, 12-month unduplicated, 2023–24.</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">For-profit</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCount(headline.forProfitSchools)}</p>
            <p className="mt-1 text-xs text-slate-600">{formatCount(headline.forProfitStudents)} students inside that for-profit count.</p>
          </article>
          <article className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700">Health schools</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{formatCount(headline.healthSchools)}</p>
            <p className="mt-1 text-xs text-slate-600">
              {formatCount(headline.healthPrivate)} private ({formatCount(headline.healthNonprofit)} nonprofit, {formatCount(headline.healthForProfit)} for-profit).
            </p>
          </article>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
          Public community and technical colleges add {formatCount(publicColleges?.institutions)} schools and {formatCount(publicColleges?.enrollment)} students, for context. IPEDS covers Title IV schools only, so it undercounts CDL, flight, coding, and real estate schools. The FMCSA Training Provider Registry lists {formatCount(cdl?.instTotal)} CDL training providers, mostly carriers.
        </p>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Title IV institution totals</h2>
          <p className="mt-1 text-sm text-slate-500">The headline cards come from the first two rows and the health row in the vertical table. Blank cells were blank in the source file.</p>
          <div className="mt-3 overflow-x-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="px-3 py-2 font-semibold">Group</th>
                  <th className="px-3 py-2 text-right font-semibold">Institutions</th>
                  <th className="px-3 py-2 text-right font-semibold">Enrollment, 12-month unduplicated, 2023–24</th>
                </tr>
              </thead>
              <tbody>
                {grandTotals.map((row) => (
                  <tr key={row.group} className="border-t">
                    <td className={`px-3 py-2 ${row.group.startsWith(' ') ? 'pl-8 text-slate-600' : 'font-medium text-slate-900'}`}>{row.group.trim()}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.institutions)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatCount(row.enrollment)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Source: {grandTotals[0]?.source}</p>
        </section>

        <section id="school-vertical-chart" className="mt-8 scroll-mt-6">
          <h2 className="text-lg font-semibold">For-profit credentials per year</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Bar length is for-profit credentials (awards) in 2023–24. Color is ad-spend strength from the research file. The two health totals overlap these programs, so they stay in the table and off this chart. CDL and NACCAS rows have no for-profit credential count. These are certificates and degrees awarded, not the number of schools.
          </p>
          <ul className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            {Object.entries(SPEND_COLORS).map(([label, color]) => (
              <li key={label} className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-end justify-between gap-3 border-b border-slate-200 pb-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Program</span>
            <span className="shrink-0 text-right text-[11px] font-semibold leading-tight text-slate-500">Credentials awarded (2023-24)</span>
          </div>
          <ul className="mt-3 space-y-3">
            {forProfitCredentialBars.map((row) => (
              <li key={row.vertical}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words text-slate-800"><ChartProgram name={row.vertical} /></span>
                  <span className="inline-flex shrink-0 items-baseline justify-end gap-1 whitespace-nowrap">
                    <span className="tabular-nums font-semibold text-slate-900">{formatCount(row.compForprofit)}</span>
                    <span className="text-xs font-normal text-slate-500">credentials</span>
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2.5 min-w-0 flex-1 rounded-full bg-slate-100">
                    <div
                      className="h-2.5 rounded-full"
                      style={{
                        width: `${(row.compForprofit / maxCredentials) * 100}%`,
                        minWidth: row.compForprofit > 0 ? '2px' : 0,
                        backgroundColor: SPEND_COLORS[row.marketingSpend] || '#94a3b8',
                      }}
                    />
                  </div>
                  <SpendBadge spend={row.marketingSpend} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-slate-500">Dental hygiene, radiologic tech and pilot rows include bachelor’s awards. All other rows follow the definition in their label.</p>
        </section>

        <section id="school-vertical-spend" className="mt-8 scroll-mt-6">
          <h2 className="text-lg font-semibold">Ad spend</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Strong</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">$106.6M</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">UTI (owns Concorde) advertising in FY2026, 11.9% of $897M revenue.</p>
              <p className="mt-2 text-xs text-slate-500">Source: SEC 10-K.</p>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Strong</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">$48.3M</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Lincoln Tech advertising in 2025, up from $38.2M in 2023.</p>
              <p className="mt-2 text-xs text-slate-500">Source: SEC.</p>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Benchmarks</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">$1,173</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">EducationDynamics median cost per enrolled student. Agency ranges: cost per lead $25–150; cost per enrolled student about $1,200–2,100.</p>
              <p className="mt-2 text-xs text-slate-500">Source: agency sources; EducationDynamics median.</p>
            </article>
          </div>
        </section>

        <section id="school-vertical-priorities" className="mt-8 scroll-mt-6">
          <h2 className="text-lg font-semibold">Priority verticals</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {PRIORITIES.map((item) => (
              <article key={item.n} className="rounded-xl border bg-card p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Priority {item.n}</p>
                <h3 className="mt-1 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Brandastic prior work</h2>
          <div className="mt-3 rounded-xl border bg-card p-5">
            <p className="text-sm leading-6 text-slate-700">No trade-school or career-college clients yet.</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />Medical and dental: DESS, Young Surgical, Salvin Dental, SmileSet.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />Wellness: Health Mate Sauna, Nordic Sauna, Ra Yoga, UFC Gym, Orangetheory.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />Automotive: KIA.</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />Logistics: Meathead Movers.</li>
            </ul>
            <p className="mt-3 text-xs text-slate-500">Named from the research file. Case-study references point at brandastic.com/work and the Canva deck where that file says so.</p>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Other school-adjacent verticals</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Beyond private, charter, and higher ed. Trade schools and early childhood chains fit Brandastic’s enrollment-marketing strengths best.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ADJACENT.map((item) => (
              <article key={item.title} className="rounded-xl border bg-card p-4">
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="school-vertical-dental" className="mt-8 scroll-mt-6">
          <h2 className="text-lg font-semibold">Dental hygiene vs dental assisting</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">IPEDS 2023–24, Title IV schools. Essentially no standalone dental-only schools. Programs sit inside multi-program allied health colleges.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <article className="rounded-xl border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">Dental hygiene</h3>
                <SpendBadge spend={hygiene?.marketingSpend} />
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatCount(hygiene?.instTotal)} schools</p>
              <p className="text-sm font-medium text-slate-500">~8,800 awards/yr</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Mostly inside public community colleges and universities. Capped seats and waitlists. They rarely buy marketing. For-profit schools are 17% of awards.</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                {HYGIENE_SECTORS.map((item) => (
                  <div key={item.label}><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{item.label}</dt><dd className="tabular-nums font-semibold">{item.value}</dd></div>
                ))}
              </dl>
              <p className="mt-3 text-xs leading-5 text-slate-500">Vertical table: {formatCount(hygiene?.instPublic)} public, {formatCount(hygiene?.instNonprofit)} nonprofit, {formatCount(hygiene?.instForprofit)} for-profit. That public count is the 156 two-year and 124 four-year schools above. CODA accredits 339 hygiene programs (17,717 students, 2024–25).</p>
            </article>
            <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">Dental assisting</h3>
                <SpendBadge spend={assisting?.marketingSpend} />
              </div>
              <p className="mt-2 text-2xl font-semibold text-slate-900">546 schools</p>
              <p className="text-sm font-medium text-slate-600">~15,400 awards/yr</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">The segment that actually buys marketing. Examples: Carrington, Concorde, Fortis. For-profit schools: 237, and those schools are 61% of awards. CODA accredits 223 assisting programs. Most are state-approved.</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">In the full table</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instTotal)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Public</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instPublic)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Nonprofit</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instNonprofit)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">For-profit</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instForprofit)}</dd></div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-slate-600">The vertical table row counts {formatCount(assisting?.instTotal)} schools and {formatCount(assisting?.completionsTotal)} awards. This section uses the later cut: 546 schools and about 15,400 awards.</p>
            </article>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <article className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-slate-900">Where hygiene programs are</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Largest states: Texas 26, California 24, Florida 20, Georgia 15. The West Coast is 15% of awards.</p>
            </article>
            <article className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-slate-900">Where assisting programs are</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">California has 80 schools and 25% of U.S. awards. 49 of those are for-profit, and they are 80% of California awards. Florida 37. Texas 33. The West Coast is 28% of awards.</p>
            </article>
          </div>

          <h3 className="mt-6 font-semibold text-slate-900">Largest assisting operators</h3>
          <p className="mt-1 text-sm text-slate-500">Campuses and assisting awards. Hygiene campuses are listed only where this cut includes them. Swipe sideways on a phone.</p>
          <div className="mt-3 overflow-x-auto rounded-xl border">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-3 py-2 font-semibold">Operator</th>
                  <th className="px-3 py-2 text-right font-semibold">Campuses</th>
                  <th className="px-3 py-2 text-right font-semibold">Assisting awards</th>
                  <th className="px-3 py-2 font-semibold">Hygiene</th>
                </tr>
              </thead>
              <tbody>
                {ASSISTING_OPERATORS.map((row) => (
                  <tr key={row.name} className="border-t">
                    <th className="px-3 py-2 text-left font-medium text-slate-900">{row.name}</th>
                    <td className="px-3 py-2 text-right tabular-nums">{row.campuses}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.awards}</td>
                    <td className="px-3 py-2 text-slate-600">{row.hygiene}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-6 font-semibold text-slate-900">Weekend in-office assisting schools</h3>
          <p className="mt-1 text-sm text-slate-500">Not in IPEDS.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border bg-card p-4">
              <p className="text-2xl font-semibold text-slate-900">190+</p>
              <p className="mt-1 font-semibold text-slate-900">Zollege in-practice schools</p>
              <a href="https://zollege.com/partnerships/" target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-[#1644ED] hover:underline">zollege.com/partnerships</a>
            </article>
            <article className="rounded-xl border bg-card p-4">
              <p className="text-2xl font-semibold text-slate-900">100+</p>
              <p className="mt-1 font-semibold text-slate-900">Accelerated Academy locations</p>
              <p className="mt-2 text-sm text-slate-600">In 24 states.</p>
            </article>
          </div>

          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Take</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">Buyers are for-profit assisting chains, especially in California. In-office schools market to both students and host practices. Brandastic’s Salvin Dental work is a proof point.</p>
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Sources: IPEDS C2024_A / HD2024 (<a href="https://nces.ed.gov/ipeds/datacenter/data/C2024_A.zip" target="_blank" rel="noreferrer" className="font-medium text-[#1644ED] hover:underline">nces.ed.gov</a>), CODA annual report (<a href="https://www.ada.org/-/media/project/ada-organization/ada/coda/files/annual_report_2025.pdf" target="_blank" rel="noreferrer" className="font-medium text-[#1644ED] hover:underline">ada.org</a>), <a href="https://zollege.com/partnerships/" target="_blank" rel="noreferrer" className="font-medium text-[#1644ED] hover:underline">zollege.com/partnerships</a>.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">How this differs from K–12 private and charter</h2>
          <ul className="mt-3 space-y-2 rounded-xl border bg-card p-5 text-sm text-slate-700">
            {K12_DIFFERENCES.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="school-vertical-table" className="mt-8 scroll-mt-6">
          <h2 className="text-lg font-semibold">Vertical table</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">★ = ideal fit for Brandastic (strong ad spend plus related Brandastic proof).</p>
          <p className="mt-1 text-sm leading-6 text-slate-600">Credentials Awarded Per Year = certificates and degrees for-profit schools awarded in 2023-24 (IPEDS). Ad-Spend Rating = how much schools in this category typically spend on advertising, i.e. budget potential for Brandastic.</p>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">Every row from the research file. Health rollup rows overlap the program rows under them. Open a row for the school counts and the public and nonprofit split.</p>
          <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-slate-500 md:hidden">
            Sort
            <select
              className="mt-1 h-10 w-full rounded-lg border bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900"
              value={`${sort.key}:${sort.dir}`}
              onChange={(event) => {
                const [key, dir] = event.target.value.split(':')
                setSort({ key, dir })
              }}
            >
              <option value="compForprofit:desc">Credentials, high to low</option>
              <option value="compForprofit:asc">Credentials, low to high</option>
              <option value="program:asc">Program, A to Z</option>
              <option value="cip:asc">CIP code</option>
            </select>
          </label>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by ad spend">
            {SPEND_FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setSpend(option)}
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${spend === option ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                aria-pressed={spend === option}
              >
                {option}
              </button>
            ))}
          </div>
          <ul className="mt-3 space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.vertical} className={`rounded-xl border p-4 ${isHealthRollup(row.vertical) ? 'border-orange-200 bg-orange-50/70' : 'bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-slate-900"><ProgramName row={row} /></h3>
                  <SpendBadge spend={row.marketingSpend} />
                </div>
                <p className="mt-1 text-xs text-slate-500">CIP code {row.cip || '—'}</p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-slate-900">{formatCount(row.compForprofit)}</p>
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Credentials awarded per year, for-profit schools</p>
                <p className="mt-3 text-sm leading-6 text-slate-700">{row.why || '—'}</p>
                <Breakdown row={row} />
              </li>
            ))}
          </ul>
          <div className="mt-3 hidden max-h-[70vh] overflow-auto rounded-xl border md:block">
            <table className="min-w-[760px] border-separate border-spacing-0 text-left text-sm">
              <thead className="sticky top-0 z-10 bg-muted">
                <tr>
                  {COLUMNS.map((column) => {
                    const active = sort.key === column.key
                    return (
                      <th key={column.key} className={`px-3 py-2 align-bottom font-semibold ${column.numeric ? 'text-right' : 'text-left'} ${column.key === 'why' ? 'min-w-[16rem]' : ''}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" onClick={() => toggleSort(column.key)} className={`inline-flex items-center gap-1 text-left hover:text-brand-orange ${column.numeric ? 'ml-auto' : ''}`}>
                          {column.label}
                          <span className="text-[10px] text-slate-400" aria-hidden="true">{active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.vertical} className={isHealthRollup(row.vertical) ? 'bg-orange-50/60' : 'bg-white'}>
                    <th className="min-w-[12rem] border-t px-3 py-3 text-left align-top font-medium text-slate-900">
                      <ProgramName row={row} />
                      <Breakdown row={row} />
                    </th>
                    <td className="whitespace-nowrap border-t px-3 py-3 align-top text-slate-600">{row.cip || '—'}</td>
                    <td className="whitespace-nowrap border-t px-3 py-3 text-right align-top text-base font-semibold tabular-nums text-slate-900">{formatCount(row.compForprofit)}</td>
                    <td className="border-t px-3 py-3 align-top"><SpendBadge spend={row.marketingSpend} /></td>
                    <td className="border-t px-3 py-3 align-top leading-6 text-slate-700">{row.why || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">{rows.length} rows. Highlighted rows are the health rollups. The large number is for-profit credentials per year.</p>
        </section>
      </div>
    </div>
  )
}
