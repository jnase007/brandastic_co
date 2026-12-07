import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const FRAMEWORK = [
  { n: '1', name: 'Stop', title: 'Borrow a known format, then break it', body: 'People already know the shape. The break is what makes them look.', tone: 'border-orange-200 bg-orange-50', kicker: 'text-brand-orange' },
  { n: '2', name: 'Stay', title: 'Open a question in the first 2 seconds', body: 'Use an authority cue. Do not put the product in the hook.', tone: 'border-blue-200 bg-blue-50', kicker: 'text-[#1644ED]' },
  { n: '3', name: 'Feel', title: 'Make it about their life', body: 'The feeling is the viewer’s day, not a feature list.', tone: 'border-violet-200 bg-violet-50', kicker: 'text-violet-700' },
  { n: '4', name: 'Finish', title: 'Every frame adds something new', body: 'Connect the beats with “but” and “therefore,” not a pile of “and then.”', tone: 'border-emerald-200 bg-emerald-50', kicker: 'text-emerald-700' },
  { n: '5', name: 'Send', title: 'Easy to retell in one sentence', body: 'Humor or surprise. The person who shares it should look good.', tone: 'border-amber-200 bg-amber-50', kicker: 'text-amber-800' },
]

const CONCEPTS = [
  {
    title: 'Empty Seat Detective',
    hook: 'A detective is on the case. The missing thing is not a person.',
    beats: 'A noir office. A file labeled “ad spend.” He follows the money down a school hallway. He opens a classroom door. One desk is empty.',
    format: 'Film noir',
    twist: 'The “victim” is an empty classroom seat.',
    cta: 'See which ads actually fill the seat.',
    style: 'Cinematic. Higgsfield lists a Cinema Studio for cinematic video.',
  },
  {
    title: 'The Ad That Graduated',
    hook: 'This Google ad is starting school today.',
    beats: 'A tiny ad on a phone. It grows into a tour. The tour becomes a first day. The ad “graduates” into a student in the doorway.',
    format: 'Coming-of-age short',
    twist: 'The student is the ad, all grown up.',
    cta: 'Follow one click all the way to day one.',
    style: 'Cinematic.',
  },
  {
    title: 'Hey principal, rate my ad',
    hook: 'Principal, be honest. Would you stop scrolling for this?',
    beats: 'A principal watches three bad school ads and winces. Then one ad names the open seat instead of the building. The wince turns into a nod.',
    format: 'Reaction video',
    twist: 'The roast is of the ads, not of the school.',
    cta: 'Want the version a principal would not roast?',
    style: 'UGC-style. Shot like a phone reaction, not a commercial.',
  },
  {
    title: 'Enrollment Season Weather Report',
    hook: 'Tomorrow: heavy inquiries, with a chance of tours.',
    beats: 'A weatherman in front of a map of the school, not the state. He points at “open seats” like a storm system. The forecast ends on a sunny first day.',
    format: 'Local news weather',
    twist: 'The weather is the enrollment calendar.',
    cta: 'Get the forecast for your open seats.',
    style: 'Cinematic, played straight like a newscast.',
  },
  {
    title: 'Mascot vs Algorithm',
    hook: 'The mascot has entered the auction.',
    beats: 'The school mascot faces a giant “algorithm” made of search bars. The mascot loses the first round. Then a clear offer lands, and the mascot wins the click.',
    format: 'Cartoon fight',
    twist: 'Brandastic is the coach, not the mascot.',
    cta: 'Put the mascot on the ads that fill seats.',
    style: 'Animated.',
  },
  {
    title: 'POV: you’re the last open seat in 3rd grade',
    hook: 'You are a chair. Third grade. One spot left.',
    beats: 'We see the room from the empty chair. Kids pass. A family tours. The chair waits. A student sits. The room is full.',
    format: 'POV skit',
    twist: 'The narrator is the seat, not the school.',
    cta: 'That last seat can still be filled.',
    style: 'UGC-style POV.',
  },
  {
    title: 'Spreadsheet Horror Trailer',
    hook: 'This fall, one director enters the spreadsheet. Not everyone comes back.',
    beats: 'A dark trailer. A cursor blinks. Rows of leads with no names. A door opens. AdToSeat puts one enrolled student next to the ad that brought them.',
    format: 'Movie trailer',
    twist: 'The monster is the spreadsheet. The rescue is the report.',
    cta: 'Leave the spreadsheet. See the student.',
    style: 'Cinematic trailer.',
  },
  {
    title: 'Unboxing a new student',
    hook: 'Unboxing day. This box is not from a store.',
    beats: 'Hands open a box on a desk. Tissue paper. A name tag. A class list with one new line. The “product” is a student on enrollment day.',
    format: 'Unboxing video',
    twist: 'Nothing in the box is for sale. It is a seat that got filled.',
    cta: 'Want that unboxing at your school?',
    style: 'UGC-style unboxing.',
  },
]

const MORE = [
  {
    title: 'The Bachelor(ette) of Enrollment',
    hook: 'Three agencies. One school. One rose.',
    beats: 'A host asks a school to meet three agencies. Two bring slogans. Brandastic brings a spreadsheet of enrolled students. The school has to choose.',
    format: 'Dating show',
    twist: 'The line is “Will you accept this lead?” The prize is a filled seat, not a date.',
    cta: 'Accept the lead that turns into a student.',
    style: 'Cinematic, played like a dating-show set.',
    testFirst: true,
  },
  {
    title: 'Enrollment Soufflé',
    hook: 'Today we bake a full class.',
    beats: 'A host sets out one Google ad and a pinch of tour. It bakes for 30 days. The oven opens on a full classroom.',
    format: 'Cooking show',
    twist: 'The recipe is not a lunch. It is enrollment.',
    cta: 'Want the recipe for a full class?',
    style: 'Cinematic, bright kitchen.',
  },
  {
    title: 'The Wild Admissions Director',
    hook: 'Here, in the wild, the admissions director hunts for one more family.',
    beats: 'A hushed narrator follows a director through a quiet hallway, a ringing phone, and a tour. The “species” finds a family. A seat is no longer empty.',
    format: 'Nature documentary',
    twist: 'The habitat is a school, narrated like the savanna.',
    cta: 'Watch how this one finds the next family.',
    style: 'Cinematic. Slow, like a nature film.',
    testFirst: true,
  },
  {
    title: 'But wait, there’s more',
    hook: 'But wait. These leads actually enroll.',
    beats: 'A loud pitchman stacks “more leads.” He stops. The next pile is smaller, and each one has a student attached. He whispers the real offer.',
    format: 'Infomercial',
    twist: 'The bonus is not more leads. It is leads that become students.',
    cta: 'Skip the extra leads. Take the ones that enroll.',
    style: 'UGC-style, shot like a late-night spot.',
  },
  {
    title: 'Fall Enrollment Finals',
    hook: 'Fourth and goal. One seat left.',
    beats: 'Two announcers call a tour like a drive. A family visits. The clock runs. The call: “Touchdown, seat filled.”',
    format: 'Sports commentary',
    twist: 'The end zone is a classroom seat.',
    cta: 'Want the play that fills the seat?',
    style: 'Cinematic, booth and field.',
    testFirst: true,
  },
  {
    title: 'Get Out of Your Lead Spreadsheet',
    hook: 'You have 30 minutes. The door is a cell in column C.',
    beats: 'A director is locked in a room papered with lead rows. Clues are tours and names. The exit opens when one row becomes an enrolled student in AdToSeat.',
    format: 'Escape room',
    twist: 'The puzzle is the spreadsheet. The key is the student.',
    cta: 'Leave the spreadsheet. Find the student.',
    style: 'Cinematic, one room, one clock.',
  },
  {
    title: 'The Last Open Seat',
    hook: 'This fall, one seat remains.',
    beats: 'A trailer voice. Empty desks. A family at the door. A name is added to the class list. The seat is taken. Title card.',
    format: 'Movie trailer',
    twist: 'The movie is one seat, not a whole school year.',
    cta: 'Fill the last open seat.',
    style: 'Cinematic trailer.',
  },
  {
    title: 'What does marketing mean?',
    hook: 'We asked a cartoon kid what marketing means.',
    beats: 'Animated cartoon kids, not real children, answer. One says “posters.” Another says “the thing that found my school.” A grown-up never appears as a real child.',
    format: 'Kid interview',
    twist: 'The honest answer is how a family found the school.',
    cta: 'Be the reason a family can explain it in one line.',
    style: 'Animated cartoon kids only. No realistic child.',
  },
]

const WFS_URL = 'https://brandastic.com/we_fill_seats/'

const WFS_ADS = [
  {
    id: 'a',
    label: 'Ad A · The pain question (lead with this)',
    img: '/strategy/we-fill-seats/ad-a.jpg',
    alt: 'Guy with arms crossed and dog sitting, headline “Is your marketing actually filling seats?”',
    headline: 'See how Brandastic fills seats. Book a consult.',
    visible: 'Is your marketing actually filling seats? Book a free strategy consult, and see the case studies.',
    full: [
      'Is your marketing actually filling seats?',
      'Inquiry counts can look healthy while seats stay empty, and one underperforming channel can hide inside the totals.',
      'Brandastic runs the Google and Meta campaigns that bring families in, and traces each enrollment back to the ad that produced it.',
      'See the CalOPS, Heart Christian Academy and Think Together case studies, then book a free strategy consultation. No obligation. No long-term contract required.',
      'Empty seats? Not on my watch. Brandastic. We fill seats.',
    ],
    cta: 'Learn More',
  },
  {
    id: 'b',
    label: 'Ad B · The turnaround line',
    img: '/strategy/we-fill-seats/ad-b.jpg',
    alt: 'Guy and dog pointing, headline “Empty seats? Not on my watch.”',
    headline: 'Empty seats? Not on my watch.',
    visible: 'Empty seats? Not on my watch. Book a free strategy consult, or start with the case studies.',
    full: [
      'Empty seats? Not on my watch.',
      'Brandastic is the enrollment marketing team that fills them. We run the campaigns, and we show which ads produced the enrolled students, not just the inquiries.',
      'Start with the case studies, or book a free strategy consultation. No obligation. No long-term contract required.',
      'Brandastic. We fill seats.',
    ],
    cta: 'Register',
  },
  {
    id: 'c',
    label: 'Ad C · The proof',
    img: '/strategy/we-fill-seats/ad-c.jpg',
    alt: 'Guy giving a thumbs-up with a happy dog, headline “We fill seats.” and the three CalOPS figures',
    headline: 'We fill seats. See the CalOPS results.',
    visible: 'We fill seats. CalOPS: 1,500+ leads a month, 118x ROAS, and enrollment 7+ percent over target.',
    full: [
      'We fill seats.',
      'At California Online Public Schools (CalOPS), the work produced 1,500+ leads a month, 118x ROAS, and enrollment 7+ percent over target.',
      "Heart Christian Academy's published case study shows 497 family inquiries and 13,217 landing-page visits across 3 campus markets. The Think Together case study is on the page as well.",
      'Watch the commercial, look at the case studies, and book a free strategy consultation. No obligation. No long-term contract required.',
      'Brandastic. We fill seats.',
    ],
    cta: 'Learn More',
  },
]

const WFS_CAROUSEL = {
  intro: 'Is your marketing actually filling seats? Swipe to see the proof, then book a free strategy consult.',
  cta: 'Register',
  cards: [
    { n: 1, headline: 'Is your marketing filling seats?', alt: 'Is your marketing actually filling seats? Swipe to see the proof.' },
    { n: 2, headline: 'Inquiries aren\'t enrollments', alt: 'Inquiry counts aren\'t enrollments. A channel can send plenty of inquiries and still leave seats empty.' },
    { n: 3, headline: 'Empty seats? Not on my watch.', alt: 'Empty seats? Not on my watch. Brandastic runs the campaigns that fill them.' },
    { n: 4, headline: 'The CalOPS results.', alt: 'The CalOPS results: 1,500+ leads a month, 118x ROAS, enrollment 7+ percent over target.' },
    { n: 5, headline: 'Heart Christian Academy results', alt: 'Heart Christian Academy: 497 family inquiries, 13,217 landing-page visits, 3 campus markets.' },
    { n: 6, headline: 'Book a free strategy consult.', alt: 'Book a free strategy consult. No obligation. No long-term contract required.' },
  ],
}

function WfsAdCard({ ad }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border bg-white">
      <div className="flex items-center gap-2 border-b px-4 py-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-orange text-[11px] font-bold text-white">B</span>
        <div className="leading-tight">
          <p className="text-xs font-semibold text-slate-900">Brandastic</p>
          <p className="text-[10px] text-slate-400">Promoted</p>
        </div>
      </div>
      <p className="px-4 pt-3 text-[11px] font-bold uppercase tracking-wide text-brand-orange">{ad.label}</p>
      <p className="px-4 pt-1 text-sm leading-6 text-slate-700">{ad.visible}</p>
      <details className="px-4 pb-2 text-sm text-slate-700">
        <summary className="cursor-pointer text-xs font-medium text-[#1644ED] hover:underline">Full intro text</summary>
        <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-3 leading-6">
          {ad.full.map((line) => <p key={line}>{line}</p>)}
        </div>
      </details>
      <img src={ad.img} alt={ad.alt} loading="lazy" className="mt-1 aspect-square w-full border-y object-cover" />
      <div className="mt-auto flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
        <p className="text-sm font-semibold leading-5 text-slate-900">{ad.headline}</p>
        <span className="shrink-0 rounded-full border border-[#1644ED] px-3 py-1 text-xs font-semibold text-[#1644ED]">{ad.cta}</span>
      </div>
    </article>
  )
}

const STEPS = [
  { id: 'pick', date: 'Dec 1, 2026', owner: 'Justin', task: 'Pick the first 2 or 3 concepts. Do not make all 8 yet.' },
  { id: 'account', date: 'Dec 8, 2026', owner: 'Brandastic team', task: 'Open Higgsfield and check the current price on higgsfield.ai/pricing. Do not guess it.' },
  { id: 'hooks', date: 'Dec 15, 2026', owner: 'Justin', task: 'Lock the hook line for each test. Product stays out of the first 2 seconds.' },
  { id: 'make', date: 'Jan 5, 2027', owner: 'Brandastic team', task: 'Make each test in 9:16 and 1:1. No realistic face of a real child.' },
  { id: 'safe', date: 'Jan 19, 2027', owner: 'Justin', task: 'Brand-safety pass: schools, families, and no identifiable real kids.' },
  { id: 'label', date: 'Feb 2, 2027', owner: 'Brandastic team', task: 'Add the AI disclosure labels Meta and TikTok require before anything runs.' },
  { id: 'proof', date: 'Feb 16, 2027', owner: 'Justin', task: 'If a concept needs proof, use only CalOPS: 1,500+ leads a month, and 118x return on ad spend.' },
  { id: 'ship', date: 'Mar 1, 2027', owner: 'Brandastic team', task: 'Keep the 2 or 3 that are clear. Park the rest.' },
]

function Checklist({ rows }) {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem('brandastic-fun-education-ads-2027') || '{}') } catch { return {} }
  })
  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try { localStorage.setItem('brandastic-fun-education-ads-2027', JSON.stringify(next)) } catch { /* checkbox still flips this visit */ }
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

export default function StrategyFunAds() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader title="Fun Education Ads (Higgsfield AI video)" description="Short, funny ads for school leaders. Test two or three before the rest." />
        </div>
        <p className="max-w-2xl text-sm text-slate-500">
          Story shape from Tuan Le (
          <a href="https://x.com/tuanle/status/2127094045239566601" target="_blank" rel="noreferrer" className="font-medium text-brand-orange hover:underline">x.com/tuanle</a>
          ). The only result lines allowed in these ads are CalOPS.
        </p>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Meet Pete</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">The Brandastic commercial mascot. He can show up in these school-leader ads.</p>
          <figure className="mt-4 overflow-hidden rounded-2xl border bg-white">
            <img src="/strategy/pete/pete-closeup.jpg" alt="Pete, the Brandastic mascot: ginger bowl cut, handlebar mustache, royal-blue three-piece suit" className="mx-auto max-h-[28rem] w-full object-contain" />
            <figcaption className="border-t px-4 py-3 text-sm text-slate-600">Pete: smug, deadpan, always fills the seats</figcaption>
          </figure>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <figure className="overflow-hidden rounded-2xl border bg-white">
              <img src="/strategy/pete/pete-character-sheet.jpg" alt="Pete character turnaround sheet: front, side and back views and details" className="mx-auto max-h-80 w-full object-contain sm:max-h-96" />
              <figcaption className="border-t px-4 py-3 text-sm text-slate-600">Front, side, and back, plus the suit details.</figcaption>
            </figure>
            <figure className="overflow-hidden rounded-2xl border bg-white">
              <img src="/strategy/pete/pete-convertible.jpg" alt="Pete and his chihuahua sidekick in a matching blue bow tie, driving a convertible" className="mx-auto max-h-80 w-full object-contain sm:max-h-96" />
              <figcaption className="border-t px-4 py-3 text-sm text-slate-600">His sidekick never leaves his side.</figcaption>
            </figure>
          </div>
        </section>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">CalOPS leads</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">1,500+</p>
            <p className="mt-1 text-xs text-slate-600">Leads a month. Published case. Not a target for these tests.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">CalOPS return</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">118x</p>
            <p className="mt-1 text-xs text-slate-600">Return on ad spend. The only other proof line.</p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">First test</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">2–3</p>
            <p className="mt-1 text-xs text-slate-600">Concepts, in 9:16 and 1:1. Not all eight.</p>
          </article>
        </div>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">The tool</p>
          <h2 className="mt-1 text-lg font-semibold">Higgsfield</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            <a href="https://higgsfield.ai" target="_blank" rel="noreferrer" className="font-semibold text-[#1644ED] hover:underline">higgsfield.ai</a> describes Higgsfield as a generative platform for creative production. Its site says teams use it to turn ideas and briefs into video, images, and audio. It lists a Cinema Studio for cinematic video.
          </p>
          <p className="mt-2 text-sm font-semibold text-amber-800">Pricing: check price on <a href="https://higgsfield.ai/pricing" target="_blank" rel="noreferrer" className="underline">higgsfield.ai/pricing</a>. This page does not quote a plan.</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Five beats, then the ad</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {FRAMEWORK.map((item) => (
              <article key={item.n} className={`rounded-xl border p-4 ${item.tone}`}>
                <p className={`text-[11px] font-bold uppercase tracking-wide ${item.kicker}`}>{item.n} · {item.name}</p>
                <h3 className="mt-1 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Eight concepts for school leaders</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Admissions and enrollment directors, heads of school, and charter network marketers. Drafts only.</p>
          <div className="mt-4 grid gap-4">
            {CONCEPTS.map((item, index) => (
              <article key={item.title} className="rounded-xl border bg-card p-5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Concept {index + 1}</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">{item.title}</h3>
                <dl className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Hook</dt><dd>{item.hook}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">15–30 seconds</dt><dd>{item.beats}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Format borrowed</dt><dd>{item.format}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Twist</dt><dd>{item.twist}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">CTA</dt><dd>{item.cta}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Look</dt><dd>{item.style}</dd></div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Even more fun concepts</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Same card, new formats. Dating show, sports commentary, and the nature documentary are the three to test first.</p>
          <div className="mt-4 grid gap-4">
            {MORE.map((item, index) => (
              <article key={item.title} className="rounded-xl border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Concept {index + 9}</p>
                  {item.testFirst ? <span className="rounded-full bg-brand-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Test first</span> : null}
                </div>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">{item.title}</h3>
                <dl className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Hook</dt><dd>{item.hook}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">15–30 seconds</dt><dd>{item.beats}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Format borrowed</dt><dd>{item.format}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Twist</dt><dd>{item.twist}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">CTA</dt><dd>{item.cta}</dd></div>
                  <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Look</dt><dd>{item.style}</dd></div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-2">
          {[
            ['AI labels', 'Put the disclosure Meta and TikTok require on any AI video before it runs.'],
            ['No real kids', 'Do not make a realistic face of an identifiable child.'],
            ['Brand-safe', 'Funny for a head of school. No scare, no mockery of a real family.'],
            ['Two shapes', 'Export 9:16 and 1:1. Test 2 or 3 concepts first.'],
          ].map(([title, body]) => (
            <article key={title} className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{title}</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">{body}</p>
            </article>
          ))}
        </section>

        <section className="mt-8">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Drafted Dec 2, 2026 · LinkedIn</p>
          <h2 className="mt-1 text-lg font-semibold">We Fill Seats LinkedIn ads</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Three single-image ads and a six-card carousel. Every ad offers a free strategy consult and points to{' '}
            <a href={WFS_URL} target="_blank" rel="noreferrer" className="font-medium text-brand-orange hover:underline">brandastic.com/we_fill_seats</a>.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {WFS_ADS.map((ad) => <WfsAdCard key={ad.id} ad={ad} />)}
          </div>

          <article className="mt-6 rounded-2xl border bg-card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Carousel · 6 cards</p>
              <span className="rounded-full border border-[#1644ED] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1644ED]">CTA: {WFS_CAROUSEL.cta}</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-700">{WFS_CAROUSEL.intro}</p>
            <div className="-mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3">
              {WFS_CAROUSEL.cards.map((card) => (
                <figure key={card.n} className="w-56 shrink-0 snap-start overflow-hidden rounded-xl border bg-white sm:w-64">
                  <img src={`/strategy/we-fill-seats/carousel-card-${card.n}.jpg`} alt={card.alt} loading="lazy" className="aspect-square w-full object-cover" />
                  <figcaption className="border-t px-3 py-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">Card {card.n}</span>
                    <span className="block text-sm font-semibold leading-5 text-slate-900">{card.headline}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-500">Scroll sideways for all six cards.</p>
          </article>

          <a href={WFS_URL} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Open the We Fill Seats landing page</a>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Next steps from Dec 1, 2026</h2>
          <Checklist rows={STEPS} />
        </section>
      </div>
    </div>
  )
}
