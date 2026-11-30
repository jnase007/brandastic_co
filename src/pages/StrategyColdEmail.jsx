import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import './education.css'

const THEIRS = [
  { label: 'Emails', value: '94,000', note: 'Sent for their client in a month.', tone: 'border-orange-200 bg-orange-50', kicker: 'text-brand-orange' },
  { label: 'Prospects', value: '63,000', note: 'Unique people in that send.', tone: 'border-blue-200 bg-blue-50', kicker: 'text-[#1644ED]' },
  { label: 'Replies', value: '1,000+', note: 'All replies. He called the reply rate about 2%.', tone: 'border-emerald-200 bg-emerald-50', kicker: 'text-emerald-700' },
  { label: 'Positive', value: '587', note: 'Positive replies that month. About 700 in May.', tone: 'border-violet-200 bg-violet-50', kicker: 'text-violet-700' },
  { label: 'Calls', value: '41', note: 'Booked that month. 71 calls in May.', tone: 'border-amber-200 bg-amber-50', kicker: 'text-amber-800' },
]

const STEPS = [
  { n: '1', title: 'Name the person first', body: 'The list has to be specific before a word of copy is written. A broad list cannot sound chosen.' },
  { n: '2', title: 'Build that list', body: 'Filters and directories, not a title dumped into a sequencer. Check a sample before a full pull.' },
  { n: '3', title: 'Email 1 does not pitch', body: 'No offer, no link, no “book a call.” Subject is 2 to 4 words, lowercase. The close asks if they want the reason they came up.' },
  { n: '4', title: 'One plain follow-up', body: 'He said the follow-up was not fancy. It added a little scarcity and repeated the same low-pressure question.' },
  { n: '5', title: 'The video comes after a reply', body: 'The first reply earns the video. The video holds the offer, the proof, and who we are. Commitment comes from the reply, not from a longer first email.' },
  { n: '6', title: 'The calendar is at the end of the video', body: 'He did not drop a booking link in the reply. The link sits where the video ends, for people who still want it.' },
]

const SCHOOL = [
  { subject: 'open seats', body: 'at some point admissions stops being about more tours and starts being about which family actually enrolls. most directors do not see the switch until a class is already short. you came up because the school still has seats open. happy to share why, if you want it.' },
  { subject: 'your waitlist', body: 'a waitlist and an empty seat can both be true. the seat is empty because the family who would take it never got a clear next step. you came up because that gap shows up on the enrollment page. happy to share the thinking if you are open.' },
  { subject: 'charter seats', body: 'charter enrollment is a count, then it is a story about which ad or which visit produced the student. you came up because the count still has room. i can explain why you specifically, if you want that.' },
]

const SENIOR = [
  { subject: 'empty units', body: 'at some point filling a community stops being about more tours and starts being about which family moves in. most directors feel that late. you came up because the community still has empty units. happy to share why, if you want it.' },
  { subject: 'your move-ins', body: 'tours can be full and move-ins can still be slow. the gap is which conversation turned into a resident. you came up because that gap is the one we noticed. i can walk through why you, if you are open.' },
  { subject: 'the census', body: 'a census number hides which outreach produced the resident and which only produced a tour. you came up because the census still has room. happy to share the thinking if you want it.' },
]

const ROLLOUT = [
  { id: 'domains', date: 'Dec 1, 2026', owner: 'Justin', task: 'Pick sending domains that are not brandastic.com.' },
  { id: 'auth', date: 'Dec 8, 2026', owner: 'Brandastic team', task: 'Turn on SPF, DKIM, and DMARC for those domains. Record the real DNS. Do not guess the records here.' },
  { id: 'warmup', date: 'Dec 15, 2026', owner: 'Brandastic team', task: 'Start warmup. Days of warmup: VERIFY. Emails per inbox per day: VERIFY.' },
  { id: 'lists', date: 'Jan 5, 2027', owner: 'Justin', task: 'Pull Apollo titles and spot-check enrollment pages for FACTS, Avela, or SchoolMint before a full school send.' },
  { id: 'copy', date: 'Jan 19, 2027', owner: 'Justin', task: 'Approve or rewrite the three school drafts and the three senior living drafts.' },
  { id: 'send', date: 'Feb 2, 2027', owner: 'Brandastic team', task: 'First small send. Daily cap stays VERIFY until we have a cited limit.' },
  { id: 'video', date: 'Feb 16, 2027', owner: 'Justin', task: 'Record the short AdToSeat video with the CalOPS and Ricoh results, and the booking link only at the end.' },
  { id: 'review', date: 'Mar 1, 2027', owner: 'Brandastic team', task: 'Read replies, honor unsubscribes, and fill the formula with our own rates. Do not paste theirs.' },
]

const TOOLS = [
  { name: 'Apollo', use: 'Titles for admissions, enrollment, executive director, and marketing director.', price: 'Check price' },
  { name: 'National school directory', use: 'About 30,558 schools, the list Justin already uses. Not a send volume.', price: 'Already ours' },
  { name: 'Senior living operator list', use: 'Operators with empty units. Count is not on this page.', price: 'Check price' },
  { name: 'Sending platform', use: 'The inbox tool that sends from the warmed domains.', price: 'Check price' },
  { name: 'Extra domains and inboxes', use: 'Separate from brandastic.com. Registrar and inbox host.', price: 'Check price' },
]

function Checklist({ storageKey, rows }) {
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') } catch { return {} }
  })
  const toggle = (id) => {
    setDone((prev) => {
      const next = { ...prev, [id]: !prev[id] }
      try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* checkbox still flips this visit */ }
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

function Draft({ item, who }) {
  return (
    <article className="rounded-xl border bg-card p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">Draft · {who}</p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Subject</p>
      <p className="font-semibold text-slate-900">{item.subject}</p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{item.body}</p>
      <p className="mt-2 text-[11px] text-slate-400">No link. No calendar. Not a sent email.</p>
    </article>
  )
}

export default function StrategyColdEmail() {
  return (
    <div className="education-shell mx-auto flex max-w-7xl gap-6">
      <div className="min-w-0 w-full max-w-4xl flex-1 px-6 py-6">
        <Link to="/strategy" className="inline-flex items-center text-sm font-medium text-brand-orange hover:underline">Strategy 2027</Link>
        <div className="mt-4">
          <PageHeader title="Cold Email Playbook (schools and senior living)" description="Their campaign, then our smaller version. Their rates are not our forecast." />
        </div>
        <p className="max-w-2xl text-sm text-slate-500">
          Aaron Shepherd’s case (
          <a href="https://x.com/aaronxshepherd/status/2127417562417791162" target="_blank" rel="noreferrer" className="font-medium text-brand-orange hover:underline">x.com/aaronxshepherd</a>
          ). The video frames three stages. The six moves below are that sequence written out, including the follow-up and where the calendar goes.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {THEIRS.map((item) => (
            <article key={item.label} className={`rounded-xl border p-4 ${item.tone}`}>
              <p className={`text-[11px] font-bold uppercase tracking-wide ${item.kicker}`}>{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{item.value}</p>
              <p className="mt-1 text-xs text-slate-600">{item.note}</p>
            </article>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Those figures are Shepherd’s client, not Brandastic. About 2% is his spoken reply rate on the 94,000 sends. Do not type it in as ours.</p>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">The six steps</h2>
          <ol className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.n} className="rounded-xl border bg-card p-4">
                <span className={`mb-3 block h-1.5 rounded-full ${['bg-brand-orange', 'bg-[#1644ED]', 'bg-violet-600', 'bg-emerald-600', 'bg-amber-500', 'bg-sky-600'][index]}`} />
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Step {step.n}</p>
                <p className="mt-1 font-semibold text-slate-900">{step.title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8 grid gap-3 md:grid-cols-2">
          <article className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-orange">Schools</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">An admissions or enrollment director at a private or charter school that still has open seats.</p>
          </article>
          <article className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Senior living</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">An executive director or marketing director at a community with empty units.</p>
          </article>
          <article className="rounded-xl border bg-card p-4 md:col-span-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Lists</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">Apollo for the titles. The national school directory Justin uses is about 30,558 schools. That is the universe, not a plan to email all of them. The senior living operator list is the other universe. On a school’s enrollment page, note FACTS, Avela, or SchoolMint when those names are there. Spot-check pages before a full pull.</p>
          </article>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Email 1 · three drafts each</h2>
          <p className="mt-1 text-sm text-slate-500">Lowercase subjects, 2 to 4 words. No pitch, no link, no calendar.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {SCHOOL.map((item) => <Draft key={item.subject} item={item} who="Schools" />)}
            {SENIOR.map((item) => <Draft key={item.subject} item={item} who="Senior living" />)}
          </div>
          <article className="mt-3 rounded-xl border border-dashed border-slate-300 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Follow-up · either vertical</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">subject: still you</p>
            <p className="mt-2 text-sm leading-6 text-slate-700">still happy to share why you came up. a few lines, only if you want them.</p>
            <p className="mt-2 text-[11px] text-slate-400">No invented deadline. No link.</p>
          </article>
        </section>

        <section className="mt-8 rounded-xl bg-[#1644ED] p-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wide text-white/70">After they reply</p>
          <p className="mt-1 text-lg font-semibold">A short video of the AdToSeat demo, then the case results, then the calendar.</p>
          <p className="mt-2 text-sm text-white/80">Proof allowed in that video: CalOPS, 1,500+ leads a month and 118x return on ad spend. Ricoh, 120x return on ad spend and 3,550 leads every 30 days. Booking link, only here: <a href="https://calendar.app.google/fXFve7FXwnVw4EbaA" className="underline" target="_blank" rel="noreferrer">calendar.app.google/fXFve7FXwnVw4EbaA</a></p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Deliverability</h2>
          <p className="mt-1 text-sm text-slate-500">Never send this from brandastic.com. Numbers we have not cited stay marked VERIFY.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              ['Sending domains', 'Separate domains, warmed up. Not brandastic.com.'],
              ['SPF, DKIM, DMARC', 'All three on each sending domain before a real send.'],
              ['Warmup time', 'VERIFY. This page does not pick a number of days.'],
              ['Daily send limit', 'VERIFY per inbox. Do not copy 94,000.'],
            ].map(([title, body]) => (
              <article key={title} className="rounded-xl border bg-card p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-amber-800">{title}</p>
                <p className="mt-2 text-sm leading-6 text-slate-700">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">Tools and costs</h2>
          <div className="mt-3 overflow-auto rounded-xl border">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-400">
                <tr><th className="px-3 py-2">Tool</th><th className="px-3 py-2">Job</th><th className="px-3 py-2">Price</th></tr>
              </thead>
              <tbody>
                {TOOLS.map((row) => (
                  <tr key={row.name} className="border-t">
                    <td className="px-3 py-2 font-semibold">{row.name}</td>
                    <td className="px-3 py-2 text-slate-600">{row.use}</td>
                    <td className="px-3 py-2">{row.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">“Check price” means we did not confirm a current list price on the vendor’s pricing page.</p>
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Scale formula, not a forecast</h2>
          <p className="mt-1 text-sm text-slate-500">Their universe was 63,000 prospects in one month. Ours is smaller. Leave the rates blank.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-dashed p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Emails sent</p><p className="mt-1 font-semibold">Input</p></div>
            <div className="rounded-xl border border-dashed p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Reply rate</p><p className="mt-1 font-semibold">Input · do not use 2%</p></div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">Replies</p><p className="mt-1 font-semibold">Emails × reply rate</p></div>
            <div className="rounded-xl border border-dashed p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Share that are positive</p><p className="mt-1 font-semibold">Input</p></div>
            <div className="rounded-xl border border-dashed p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Share of positive that book</p><p className="mt-1 font-semibold">Input</p></div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><p className="text-[11px] font-bold uppercase tracking-wide text-[#1644ED]">Calls</p><p className="mt-1 font-semibold">Positive replies × book rate</p></div>
          </div>
          <p className="mt-3 text-sm text-slate-600">School ceiling to type in later: about 30,558 schools in the directory. That is not 30,558 emails.</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold">90 days from Dec 1, 2026</h2>
          <Checklist storageKey="brandastic-cold-email-2027" rows={ROLLOUT} />
        </section>

        <section className="mt-8 rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold">Compliance</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
            <li>CAN-SPAM: say who the email is from, include a real postal address, and include a working unsubscribe.</li>
            <li>Use Brandastic’s real street address. It is not printed on this page.</li>
            <li>Honor an unsubscribe. Do not keep that address on the next send.</li>
          </ul>
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {['Emails sent', 'Prospects', 'Replies', 'Positive replies', 'Calls booked', 'Unsubscribes'].map((item) => (
            <article key={item} className="rounded-xl border bg-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Track</p>
              <p className="mt-1 text-sm font-semibold">{item}</p>
              <p className="mt-1 text-xs text-slate-500">Our number, after we send. Not theirs.</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  )
}
