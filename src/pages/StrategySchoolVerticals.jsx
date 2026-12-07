import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { findTotal, findVertical, forProfitCredentialBars, grandTotals, schoolHeadline, tradeVerticals } from '../lib/schoolVerticalsData'
import { SPEND_COLORS, formatCount, isHealthRollup, linkParts } from '../lib/schoolVerticals'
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
  { key: 'vertical', label: 'Vertical' },
  { key: 'instTotal', label: 'Schools', numeric: true },
  { key: 'instPublic', label: 'Public', numeric: true },
  { key: 'instNonprofit', label: 'Nonprofit', numeric: true },
  { key: 'instForprofit', label: 'For-profit schools', numeric: true },
  { key: 'completionsTotal', label: 'Credentials / yr', numeric: true },
  { key: 'compPublic', label: 'Public credentials', numeric: true },
  { key: 'compNonprofit', label: 'Nonprofit credentials', numeric: true },
  { key: 'compForprofit', label: 'For-profit credentials', numeric: true },
  { key: 'metric', label: 'What the count is' },
  { key: 'marketingSpend', label: 'Ad spend' },
  { key: 'spendReason', label: 'Why this spend' },
  { key: 'exampleSchools', label: 'Example schools' },
  { key: 'brandasticPriorWork', label: 'Brandastic prior work' },
  { key: 'source', label: 'Source' },
]

const SPEND_FILTERS = ['All', 'Strong', 'Medium', 'Weak-Medium', 'Weak']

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
    const filtered = tradeVerticals.filter((row) => spend === 'All' || row.marketingSpend === spend)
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
            Bar length is for-profit credentials (awards) in 2023–24. Color is ad-spend strength from the research file. The two health totals overlap these programs, so they stay in the table and off this chart. CDL and NACCAS rows have no for-profit credential count.
          </p>
          <ul className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
            {Object.entries(SPEND_COLORS).map(([label, color]) => (
              <li key={label} className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </li>
            ))}
          </ul>
          <ul className="mt-4 space-y-3">
            {forProfitCredentialBars.map((row) => (
              <li key={row.vertical}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words text-slate-800">{row.vertical}</span>
                  <span className="shrink-0 tabular-nums font-semibold text-slate-900">{formatCount(row.compForprofit)}</span>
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

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Dental hygiene vs dental assisting</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <article className="rounded-xl border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">Dental hygiene</h3>
                <SpendBadge spend={hygiene?.marketingSpend} />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">Mostly inside public community colleges and universities. Capped seats.</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Programs</dt><dd className="tabular-nums font-semibold">{formatCount(hygiene?.instTotal)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Public</dt><dd className="tabular-nums font-semibold">{formatCount(hygiene?.instPublic)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Nonprofit</dt><dd className="tabular-nums font-semibold">{formatCount(hygiene?.instNonprofit)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">For-profit</dt><dd className="tabular-nums font-semibold">{formatCount(hygiene?.instForprofit)}</dd></div>
              </dl>
            </article>
            <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">Dental assisting</h3>
                <SpendBadge spend={assisting?.marketingSpend} />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">The segment that actually buys marketing. Examples: Carrington, Concorde, Fortis.</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Programs</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instTotal)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Public</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instPublic)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Nonprofit</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instNonprofit)}</dd></div>
                <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">For-profit</dt><dd className="tabular-nums font-semibold">{formatCount(assisting?.instForprofit)}</dd></div>
              </dl>
            </article>
          </div>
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
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Every row from the research file. Health rollup rows overlap the program rows under them. On a phone, swipe the table sideways.
          </p>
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
          <div className="mt-3 max-h-[70vh] overflow-auto rounded-xl border">
            <table className="min-w-[1680px] border-separate border-spacing-0 text-left text-sm">
              <thead className="sticky top-0 z-10 bg-muted">
                <tr>
                  {COLUMNS.map((column) => {
                    const active = sort.key === column.key
                    return (
                      <th key={column.key} className={`whitespace-nowrap px-3 py-2 font-semibold ${column.numeric ? 'text-right' : 'text-left'}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" onClick={() => toggleSort(column.key)} className={`inline-flex items-center gap-1 hover:text-brand-orange ${column.numeric ? 'ml-auto' : ''}`}>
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
                  <tr key={row.vertical} className={`border-t ${isHealthRollup(row.vertical) ? 'bg-orange-50/60' : 'bg-white'}`}>
                    <th className="min-w-[16rem] border-t px-3 py-2 text-left align-top font-medium text-slate-900">{row.vertical}</th>
                    {['instTotal', 'instPublic', 'instNonprofit', 'instForprofit', 'completionsTotal', 'compPublic', 'compNonprofit', 'compForprofit'].map((key) => (
                      <td key={key} className="whitespace-nowrap border-t px-3 py-2 text-right align-top tabular-nums">{formatCount(row[key])}</td>
                    ))}
                    <td className="min-w-[16rem] border-t px-3 py-2 align-top text-slate-600">{row.metric || '—'}</td>
                    <td className="border-t px-3 py-2 align-top"><SpendBadge spend={row.marketingSpend} /></td>
                    <td className="min-w-[18rem] border-t px-3 py-2 align-top text-slate-600">{row.spendReason || '—'}</td>
                    <td className="min-w-[16rem] border-t px-3 py-2 align-top text-slate-600"><LinkedText text={row.exampleSchools} /></td>
                    <td className="min-w-[16rem] border-t px-3 py-2 align-top text-slate-600"><LinkedText text={row.brandasticPriorWork} /></td>
                    <td className="min-w-[18rem] border-t px-3 py-2 align-top text-slate-600"><LinkedText text={row.source} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">{rows.length} rows. Highlighted rows are the health rollups.</p>
        </section>
      </div>
    </div>
  )
}
