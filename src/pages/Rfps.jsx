import { useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardList, DollarSign, ExternalLink, FileText, Folder, HelpCircle, PenLine, Phone, Presentation } from 'lucide-react'
import { educationRfps, expectedRfps, sharedRfpDocs } from '../data/educationRfps'
import { nonEducationMarketingRfps } from '../data/nonEducationMarketingRfps'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { cn } from '../lib/utils'
import {
  SIGN_OFF_STEPS,
  applyRfpProgress,
  applyStepToggle,
  defaultRfpProgress,
  fetchEducationRfpProgress,
  progressFromRow,
  saveEducationRfpProgress,
  signoffCount,
} from '../lib/rfpProgress'
import {
  RFP_SECTORS,
  RFP_STATUSES,
  RFP_WORK_TYPES,
  countRfpsBySector,
  countRfpsByWorkType,
  rfpSector,
  daysLeftLabel,
  notAFitLabel,
  platformLabel,
  dueMonthMeta,
  formatCountdown,
  formatExpectedWindow,
  formatMonth,
  formatRfpDate,
  formatRfpDateLong,
  formatWeekday,
  groupDocEntries,
  groupEventsByDate,
  localIso,
  matchesRfpFilters,
  monthMatrix,
  parseMonthWindow,
  shiftMonth,
  sortRfps,
  summarizeRfps,
  telHref,
  upcomingEvents,
  visibleCalendarMonths,
  workTypeLabel,
} from '../lib/rfps'

const URGENCY = {
  red: {
    dot: 'bg-red-500',
    text: 'text-red-700',
    soft: 'bg-red-50',
    border: 'border-red-200',
    bar: 'bg-red-500',
    chip: 'bg-red-100 text-red-800',
    label: '10 days or less',
  },
  amber: {
    dot: 'bg-amber-500',
    text: 'text-amber-800',
    soft: 'bg-amber-50',
    border: 'border-amber-200',
    bar: 'bg-amber-500',
    chip: 'bg-amber-100 text-amber-900',
    label: '11–30 days',
  },
  green: {
    dot: 'bg-emerald-500',
    text: 'text-emerald-800',
    soft: 'bg-emerald-50',
    border: 'border-emerald-200',
    bar: 'bg-emerald-500',
    chip: 'bg-emerald-100 text-emerald-800',
    label: 'More than 30 days',
  },
  closed: {
    dot: 'bg-slate-400',
    text: 'text-slate-500',
    soft: 'bg-slate-50',
    border: 'border-slate-200',
    bar: 'bg-slate-300',
    chip: 'bg-slate-100 text-slate-600',
    label: 'Past due',
  },
}

const STATUS_CHIP = {
  New: 'bg-slate-100 text-slate-700',
  Reviewing: 'bg-sky-100 text-sky-800',
  'In progress': 'bg-orange-100 text-orange-800',
  Submitted: 'bg-violet-100 text-violet-800',
  Won: 'bg-emerald-100 text-emerald-800',
  Lost: 'bg-red-100 text-red-700',
  Pass: 'bg-slate-100 text-slate-500',
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function tone(urgency) {
  return URGENCY[urgency] || URGENCY.closed
}

function FitMeter({ fit }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Fit ${fit} of 5`} title={`Fit ${fit} of 5`}>
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={cn('h-2 w-2 rounded-full', step <= fit ? 'bg-brand-orange' : 'bg-slate-200')} />
        ))}
      </span>
      <span className="text-xs font-semibold tabular-nums text-slate-700">{fit}</span>
    </span>
  )
}

const DUE_MONTH_CHIP = {
  rose: 'bg-rose-100 text-rose-800',
  sky: 'bg-sky-100 text-sky-800',
  teal: 'bg-teal-100 text-teal-800',
  amber: 'bg-amber-100 text-amber-900',
  violet: 'bg-violet-100 text-violet-800',
}

function StatusSelect({ rfp, onChange }) {
  return (
    <select
      aria-label={`Status for ${rfp.shortName}`}
      data-testid="rfp-status"
      value={rfp.status}
      onChange={(event) => onChange(rfp.id, event.target.value)}
      className={cn(
        'h-8 cursor-pointer rounded-full border border-transparent px-2.5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#1644ED]',
        STATUS_CHIP[rfp.status] || STATUS_CHIP.New,
      )}
    >
      {RFP_STATUSES.map((status) => (
        <option key={status} value={status}>{status}</option>
      ))}
    </select>
  )
}

function DateSubmittedField({ rfp, onChange }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Date submitted</span>
      <input
        type="date"
        aria-label={`Date submitted for ${rfp.shortName}`}
        data-testid="rfp-date-submitted"
        value={rfp.dateSubmitted || ''}
        onChange={(event) => onChange(rfp.id, event.target.value)}
        className="h-8 w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800"
      />
      <span data-testid="rfp-date-submitted-label" className="text-xs font-medium text-slate-600">
        {rfp.dateSubmitted ? formatRfpDateLong(rfp.dateSubmitted) : 'Not submitted'}
      </span>
    </label>
  )
}

function SignOffChecklist({ rfp, onToggle, error }) {
  const done = signoffCount(rfp.signoff)
  const complete = done === SIGN_OFF_STEPS.length
  return (
    <div data-testid="rfp-signoff" className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Team sign-off</p>
        <span
          data-testid="rfp-signoff-count"
          className={cn(
            'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
            complete ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600',
          )}
        >
          {done}/{SIGN_OFF_STEPS.length}
        </span>
      </div>
      <ul className="space-y-1">
        {SIGN_OFF_STEPS.map((step) => {
          const checked = Boolean(rfp.signoff?.[step.key])
          return (
            <li key={step.key}>
              <label className="flex items-start gap-2 text-xs leading-4 text-slate-600">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(rfp.id, step.key)}
                  data-testid={`rfp-step-${step.number}`}
                  aria-label={`${step.number}. ${step.owner} — ${step.task}`}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-emerald-600"
                />
                <span className="min-w-0">
                  <span className="font-semibold text-slate-800">
                    {step.number}. {step.owner}
                  </span>
                  <span> — {step.task}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {error ? (
        <p role="alert" data-testid="rfp-save-error" className="mt-1.5 text-[11px] font-medium text-red-600">{error}</p>
      ) : null}
    </div>
  )
}

function ContactLines({ contact }) {
  if (!contact?.name && !contact?.email && !contact?.phone) {
    return <span className="text-slate-400">Not listed</span>
  }
  const phone = telHref(contact.phone)
  return (
    <span className="flex flex-col gap-0.5">
      {contact.name ? <span className="font-medium text-slate-800">{contact.name}</span> : null}
      {contact.email ? (
        <a href={`mailto:${contact.email}`} className="break-words text-[#1644ED] hover:underline">{contact.email}</a>
      ) : null}
      {phone ? (
        <a href={phone} className="inline-flex items-center gap-1 text-[#1644ED] hover:underline">
          <Phone className="h-3 w-3" aria-hidden="true" />
          {contact.phone}
        </a>
      ) : null}
    </span>
  )
}

function RegistrationChips({ items }) {
  if (!items?.length) return <span className="text-slate-400">None stated</span>
  return (
    <span className="flex flex-wrap gap-1">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{item}</span>
      ))}
    </span>
  )
}

function DueBlock({ rfp }) {
  const month = dueMonthMeta(rfp.dueDate)
  const upcoming = (rfp.milestones || []).filter((item) => item.date >= localIso())
  return (
    <span className="flex flex-col gap-1" data-testid="rfp-due">
      <span
        data-testid="rfp-due-month"
        data-due-tone={month.tone}
        className={cn('inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-bold', DUE_MONTH_CHIP[month.tone] || DUE_MONTH_CHIP.violet)}
      >
        {month.name}
      </span>
      <span data-testid="rfp-due-date" className="font-semibold text-slate-900">{formatRfpDateLong(rfp.dueDate)}</span>
      <span className="text-xs leading-4 text-slate-600">{rfp.dueTimeLocal}</span>
      {rfp.dueTimePt !== rfp.dueTimeLocal ? <span className="text-xs font-semibold leading-4 text-slate-800">{rfp.dueTimePt}</span> : null}
      {upcoming.map((item) => (
        <span key={item.id} className="text-[11px] text-slate-500">{item.label} {formatRfpDate(item.date)}</span>
      ))}
    </span>
  )
}

function DaysBadge({ rfp }) {
  const style = tone(rfp.urgency)
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-bold tabular-nums', style.chip)}>
      {daysLeftLabel(rfp.past ? -1 : rfp.daysLeft)}
    </span>
  )
}

const trackedRfps = [...educationRfps, ...nonEducationMarketingRfps]

function SectorLabel({ rfp }) {
  return (
    <span
      data-testid="rfp-sector"
      className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700"
    >
      {rfpSector(rfp)}
    </span>
  )
}

function WorkTypeLabel({ rfp }) {
  const label = workTypeLabel(rfp)
  if (!label) return null
  return (
    <span
      data-testid="rfp-work-type"
      className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700"
    >
      {label}
    </span>
  )
}

function PlatformLabel({ rfp }) {
  const label = platformLabel(rfp)
  const unfit = notAFitLabel(rfp)
  if (!label && !unfit) return null
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {label ? (
        <span
          data-testid="rfp-platform"
          className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700"
        >
          {label}
        </span>
      ) : null}
      {unfit ? (
        <span
          data-testid="rfp-not-a-fit"
          className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-950"
        >
          {unfit}
        </span>
      ) : null}
    </span>
  )
}

function SectorFilter({ value, counts, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Sector</legend>
      <div
        role="radiogroup"
        aria-label="Filter RFPs by sector"
        data-testid="rfp-filter-sector"
        className="mt-1 flex flex-wrap gap-2"
      >
        {RFP_SECTORS.map((option) => {
          const selected = value === option.id
          const count = counts[option.id]
          const countLabel = `${count} ${count === 1 ? 'RFP' : 'RFPs'}`
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${option.label}, ${countLabel}`}
              data-testid={`rfp-filter-sector-${option.id}`}
              onClick={() => onChange(option.id)}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full border px-3 text-sm font-semibold outline-none transition sm:h-9',
                'focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2',
                selected
                  ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 hover:text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-slate-500 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              <span>{option.label}</span>
              <span className={cn('tabular-nums', selected ? 'text-white' : 'text-slate-600')}>{countLabel}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function WorkTypeFilter({ value, counts, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Work type</legend>
      <div
        role="radiogroup"
        aria-label="Filter RFPs by work type"
        data-testid="rfp-filter-work-type"
        className="mt-1 flex flex-wrap gap-2"
      >
        {RFP_WORK_TYPES.map((option) => {
          const selected = value === option.id
          const count = counts[option.id]
          const countLabel = `${count} ${count === 1 ? 'RFP' : 'RFPs'}`
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${option.label}, ${countLabel}`}
              data-testid={`rfp-filter-work-type-${option.id}`}
              onClick={() => onChange(option.id)}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full border px-3 text-sm font-semibold outline-none transition sm:h-9',
                'focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2',
                selected
                  ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 hover:text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-slate-500 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              <span>{option.label}</span>
              <span className={cn('tabular-nums', selected ? 'text-white' : 'text-slate-600')}>{countLabel}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

const VALUE_SOURCE = {
  'Official Q&A': { chip: 'bg-emerald-100 text-emerald-800', panel: 'border-emerald-200 bg-emerald-50' },
  'Official RFP': { chip: 'bg-emerald-100 text-emerald-800', panel: 'border-emerald-200 bg-emerald-50' },
  'RFP scope': { chip: 'bg-emerald-100 text-emerald-800', panel: 'border-emerald-200 bg-emerald-50' },
  'Brandastic bid': { chip: 'bg-orange-100 text-orange-800', panel: 'border-orange-200 bg-orange-50' },
  'Brandastic draft': { chip: 'bg-orange-100 text-orange-800', panel: 'border-orange-200 bg-orange-50' },
  'Media only': { chip: 'bg-amber-100 text-amber-900', panel: 'border-amber-200 bg-amber-50' },
  'Unconfirmed est.': { chip: 'bg-violet-100 text-violet-800', panel: 'border-violet-200 bg-violet-50' },
  'Prior pool cap': { chip: 'bg-sky-100 text-sky-800', panel: 'border-sky-200 bg-sky-50' },
  'Not disclosed': { chip: 'bg-slate-200 text-slate-600', panel: 'border-slate-200 bg-slate-50' },
  'Stated budget': { chip: 'bg-emerald-100 text-emerald-800', panel: 'border-emerald-200 bg-emerald-50' },
}

function valueMeta(source) {
  return VALUE_SOURCE[source] || VALUE_SOURCE['Not disclosed']
}

function ValueBlock({ value }) {
  if (!value?.summary) return null
  const meta = valueMeta(value.source)
  return (
    <div className={cn('min-w-0 rounded-xl border px-3 py-2', meta.panel)} data-testid="rfp-value">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Est. Value</p>
        {value.source ? (
          <span className={cn('inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', meta.chip)}>
            {value.source}
          </span>
        ) : null}
      </div>
      <p className="mt-1 break-words text-sm font-semibold leading-snug text-slate-900 tabular-nums">{value.summary}</p>
      {value.detail ? <p className="mt-1 break-words text-xs leading-5 text-slate-600">{value.detail}</p> : null}
    </div>
  )
}

function PortalLink({ url }) {
  if (!url) return <span className="text-slate-400">No link</span>
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#1644ED] hover:underline">
      Portal
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  )
}

const DOC_META = {
  'RFP document': { icon: FileText, chip: 'bg-slate-100 text-slate-700', accent: 'border-l-slate-400' },
  'Response draft': { icon: PenLine, chip: 'bg-orange-100 text-orange-800', accent: 'border-l-orange-400' },
  Questions: { icon: HelpCircle, chip: 'bg-sky-100 text-sky-800', accent: 'border-l-sky-400' },
  Deck: { icon: Presentation, chip: 'bg-violet-100 text-violet-800', accent: 'border-l-violet-400' },
  Pricing: { icon: DollarSign, chip: 'bg-emerald-100 text-emerald-800', accent: 'border-l-emerald-400' },
  Forms: { icon: ClipboardList, chip: 'bg-amber-100 text-amber-900', accent: 'border-l-amber-400' },
  Folder: { icon: Folder, chip: 'bg-slate-100 text-slate-700', accent: 'border-l-slate-500' },
}

function docMeta(label) {
  return DOC_META[label] || { icon: FileText, chip: 'bg-slate-100 text-slate-700', accent: 'border-l-slate-300' }
}

function DriveFolderLink({ rfp }) {
  const folder = typeof rfp?.folder === 'string' ? rfp.folder.trim() : ''
  if (!folder) {
    return <span className="text-xs font-medium text-slate-400">No folder yet</span>
  }
  return (
    <a
      href={folder}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="rfp-folder"
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 border-l-2 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#1644ED]/40 hover:bg-slate-50 hover:text-[#1644ED]',
        'border-l-slate-500',
      )}
    >
      <Folder className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
      Drive Folder
      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
    </a>
  )
}

function SharedRfpDocsCard() {
  const groups = groupDocEntries(sharedRfpDocs)
  return (
    <section aria-labelledby="shared-rfp-docs-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="rfp-shared-docs">
      <h2 id="shared-rfp-docs-title" className="text-base font-semibold text-slate-900">Shared RFP docs</h2>
      <p className="mt-1 text-sm text-slate-500">Drive folder used across education proposals.</p>
      <div className="mt-4 space-y-4">
        {groups.map((group) => {
          const meta = docMeta(group.label)
          const Icon = meta.icon
          return (
            <div key={group.label}>
              <p className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {group.label}
              </p>
              <ul className={cn('grid gap-2', group.docs.length > 1 && 'lg:grid-cols-2')}>
                {group.docs.map((doc) => (
                  <li key={doc.url} className="min-w-0">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 border-l-2 bg-slate-50 px-3 py-2.5 text-left hover:border-[#1644ED]/40 hover:bg-white',
                        meta.accent,
                      )}
                    >
                      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', meta.chip)}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 break-words text-sm font-semibold leading-5 text-slate-900">{doc.title}</span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function FilterSelect({ label, value, onChange, children, testId }) {
  return (
    <label className="text-xs font-semibold text-slate-500">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid={testId}
        className="mt-1 block h-11 w-full rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 sm:h-9"
      >
        {children}
      </select>
    </label>
  )
}

function RfpCard({ rfp, onStatus, onDate, onStep, saveError }) {
  const style = tone(rfp.urgency)
  return (
    <article data-testid="rfp-card" data-rfp-id={rfp.id} className={cn('min-w-0 rounded-2xl border bg-white p-4 shadow-sm', style.border)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{rfp.state} · {rfp.solicitationNumber}</p>
          <h3 className="mt-1 text-base font-semibold leading-snug text-slate-900">{rfp.title}</h3>
          <p className="mt-1 text-sm font-medium text-slate-700">{rfp.agency}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <SectorLabel rfp={rfp} />
            <WorkTypeLabel rfp={rfp} />
            <PlatformLabel rfp={rfp} />
          </div>
        </div>
        <DaysBadge rfp={rfp} />
      </div>
      <div className="mt-3">
        <ValueBlock value={rfp.value} />
      </div>
      <div className={cn('mt-3 rounded-xl px-3 py-2', style.soft)}>
        <DueBlock rfp={rfp} />
      </div>
      <p className="mt-3 text-sm leading-5 text-slate-600">{rfp.scope}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <FitMeter fit={rfp.fit} />
        <StatusSelect rfp={rfp} onChange={onStatus} />
        <PortalLink url={rfp.url} />
      </div>
      <div className="mt-3 max-w-full">
        <DateSubmittedField rfp={rfp} onChange={onDate} />
      </div>
      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <SignOffChecklist rfp={rfp} onToggle={onStep} error={saveError} />
      </div>
      <div className="mt-3 text-sm">
        <ContactLines contact={rfp.contact} />
      </div>
      <div className="mt-3">
        <RegistrationChips items={rfp.registrations} />
      </div>
      {rfp.notes ? <p className="mt-3 text-sm leading-5 text-slate-600">{rfp.notes}</p> : null}
      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">Folder</p>
        <DriveFolderLink rfp={rfp} />
      </div>
    </article>
  )
}

const COLUMNS = [
  { key: 'agency', label: 'Agency' },
  { key: 'title', label: 'Title' },
  { key: 'state', label: 'State' },
  { key: 'solicitation', label: 'Solicitation' },
  { key: 'due', label: 'Due' },
  { key: 'days', label: 'Days left' },
  { key: 'fit', label: 'Fit' },
  { key: 'status', label: 'Status' },
]

function initialProgressMap() {
  return Object.fromEntries(trackedRfps.map((rfp) => [rfp.id, defaultRfpProgress(rfp)]))
}

export default function Rfps() {
  const { user } = useAuth()
  const [now, setNow] = useState(() => new Date())
  const [fit, setFit] = useState('all')
  const [status, setStatus] = useState('all')
  const [state, setState] = useState('all')
  const [workType, setWorkType] = useState('all')
  const [sector, setSector] = useState('all')
  const [date, setDate] = useState('')
  const [sortKey, setSortKey] = useState('due')
  const [sortDir, setSortDir] = useState('asc')
  const [calendarStart, setCalendarStart] = useState('2026-12')
  const [progressById, setProgressById] = useState(initialProgressMap)
  const [saveErrors, setSaveErrors] = useState({})
  const progressRef = useRef(progressById)
  const savedRef = useRef(progressById)
  const dirtyRef = useRef(new Set())
  const queueRef = useRef({})

  useEffect(() => {
    const previous = document.title
    document.title = 'RFPs'
    let robots = document.querySelector('meta[name="robots"]')
    const created = !robots
    if (!robots) {
      robots = document.createElement('meta')
      robots.setAttribute('name', 'robots')
      document.head.appendChild(robots)
    }
    const prior = robots.getAttribute('content')
    robots.setAttribute('content', 'noindex, nofollow, noarchive')
    return () => {
      document.title = previous
      if (created) robots.remove()
      else if (prior == null) robots.removeAttribute('content')
      else robots.setAttribute('content', prior)
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadProgress() {
      try {
        const rows = await fetchEducationRfpProgress(supabase)
        if (cancelled) return
        setProgressById(() => {
          const next = { ...progressRef.current }
          const saved = { ...savedRef.current }
          for (const rfp of trackedRfps) {
            if (dirtyRef.current.has(rfp.id)) continue
            const row = rows.find((item) => item.rfp_id === rfp.id)
            if (!row) continue
            const progress = progressFromRow(row, rfp.status)
            next[rfp.id] = progress
            saved[rfp.id] = progress
          }
          progressRef.current = next
          savedRef.current = saved
          return next
        })
      } catch (error) {
        console.warn('Education RFP progress unavailable, using static defaults.', error?.message || error)
      }
    }
    loadProgress()
    return () => {
      cancelled = true
    }
  }, [])

  const commitProgress = (rfpId, next) => {
    const merged = { ...progressRef.current, [rfpId]: next }
    progressRef.current = merged
    setProgressById(merged)
  }

  const persistProgress = (rfpId, next) => {
    dirtyRef.current.add(rfpId)
    commitProgress(rfpId, next)
    setSaveErrors((current) => ({ ...current, [rfpId]: '' }))
    const run = async () => {
      try {
        await saveEducationRfpProgress(supabase, rfpId, next, user?.id ?? null)
        savedRef.current = { ...savedRef.current, [rfpId]: next }
        if (progressRef.current[rfpId] === next) {
          setSaveErrors((current) => ({ ...current, [rfpId]: '' }))
        }
      } catch (error) {
        console.warn('Education RFP progress save failed.', error?.message || error)
        if (progressRef.current[rfpId] === next) {
          commitProgress(rfpId, savedRef.current[rfpId] || defaultRfpProgress(trackedRfps.find((rfp) => rfp.id === rfpId)))
        }
        setSaveErrors((current) => ({ ...current, [rfpId]: 'Could not save. Try again.' }))
      }
    }
    const previous = queueRef.current[rfpId] || Promise.resolve()
    queueRef.current[rfpId] = previous.then(run, run)
  }

  const changeStatus = (rfpId, nextStatus) => {
    const previous = progressRef.current[rfpId]
    if (!previous || previous.status === nextStatus) return
    persistProgress(rfpId, { ...previous, status: nextStatus })
  }

  const changeDate = (rfpId, dateSubmitted) => {
    const previous = progressRef.current[rfpId]
    const value = dateSubmitted || null
    if (!previous || previous.dateSubmitted === value) return
    persistProgress(rfpId, { ...previous, dateSubmitted: value })
  }

  const toggleStep = (rfpId, stepKey) => {
    const previous = progressRef.current[rfpId]
    if (!previous) return
    persistProgress(rfpId, applyStepToggle(previous, stepKey, localIso()))
  }

  const tracked = useMemo(
    () => trackedRfps.map((rfp) => applyRfpProgress(rfp, progressById[rfp.id])),
    [progressById],
  )
  const summary = useMemo(() => summarizeRfps(tracked, now), [tracked, now])
  const open = useMemo(
    () => sortRfps(summary.open.filter((rfp) => matchesRfpFilters(rfp, { fit, status, state, workType, sector, date })), sortKey, sortDir),
    [summary.open, fit, status, state, workType, sector, date, sortKey, sortDir],
  )
  const closed = useMemo(
    () => sortRfps(summary.closed.filter((rfp) => matchesRfpFilters(rfp, { fit, status, state, workType, sector, date })), sortKey, sortDir),
    [summary.closed, fit, status, state, workType, sector, date, sortKey, sortDir],
  )
  const events = useMemo(() => groupEventsByDate(upcomingEvents(trackedRfps, now)), [now])
  const calendarLast = '2027-12'
  const calendarMonths = useMemo(
    () => visibleCalendarMonths(calendarStart, calendarLast),
    [calendarStart],
  )
  const expectedByMonth = useMemo(() => {
    const map = new Map()
    for (const lead of expectedRfps) {
      for (const month of parseMonthWindow(lead.expectedMonth)) {
        const list = map.get(month) || []
        list.push(lead)
        map.set(month, list)
      }
    }
    return map
  }, [])
  const eventsByDate = useMemo(() => {
    const map = new Map(events.map((group) => [group.date, group]))
    return map
  }, [events])
  const states = useMemo(
    () => [...new Set(trackedRfps.map((rfp) => rfp.state))].sort(),
    [],
  )
  const fits = useMemo(
    () => [...new Set(trackedRfps.map((rfp) => rfp.fit))].sort((a, b) => b - a),
    [],
  )
  const today = localIso(now)
  const workTypeCounts = useMemo(
    () => countRfpsByWorkType(trackedRfps.filter((rfp) => matchesRfpFilters(rfp, { sector }))),
    [sector],
  )
  const sectorCounts = useMemo(
    () => countRfpsBySector(trackedRfps.filter((rfp) => matchesRfpFilters(rfp, { workType }))),
    [workType],
  )
  const filtersActive = fit !== 'all' || status !== 'all' || state !== 'all' || workType !== 'all' || sector !== 'all' || Boolean(date)

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((dir) => (dir === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir(key === 'fit' ? 'desc' : 'asc')
    }
  }

  const toggleDate = (iso) => setDate((current) => (current === iso ? '' : iso))

  return (
    <div className="min-h-full min-w-0 bg-[#f6f7fb] px-4 py-6 lg:px-8">
      <div className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-col gap-6">
        <header>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Sales</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Education RFPs</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Open education and non-education solicitations. Days left update from today. Times are shown in Pacific.
            Est. Value on each card separates official budgets, Brandastic fees, pass-through media, and unconfirmed estimates.
          </p>
        </header>

        <SharedRfpDocsCard />

        <section aria-label="RFP summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Open RFPs" value={summary.open.length} hint="Still before the deadline" testId="rfp-kpi-open" />
          <Kpi
            label="Due in 14 days"
            value={summary.dueSoon.length}
            hint={summary.dueSoon.map((rfp) => rfp.shortName).join(', ') || 'None this window'}
            testId="rfp-kpi-soon"
            accent="red"
          />
          <Kpi
            label="In progress"
            value={summary.inProgress.length}
            hint={summary.inProgress.map((rfp) => rfp.shortName).join(', ') || 'No decks started'}
            testId="rfp-kpi-progress"
            accent="orange"
          />
          <Kpi
            label="Next deadline"
            value={summary.next ? formatCountdown(summary.next.dueAt, now) : 'None'}
            hint={summary.next ? `${summary.next.shortName} · ${formatRfpDate(summary.next.dueDate)} · ${summary.next.dueTimePt}` : 'No open deadlines'}
            testId="rfp-kpi-next"
            accent="blue"
          />
        </section>

        <section aria-labelledby="rfp-timeline-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="rfp-timeline-title" className="text-base font-semibold text-slate-900">Deadline timeline</h2>
              <p className="mt-1 text-sm text-slate-500">Proposal due dates plus pre-proposal and question dates, through December 2027. Click a day to filter the list. Expected leads are marked by month, not as deadlines.</p>
            </div>
            <ul className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
              {['red', 'amber', 'green'].map((key) => (
                <li key={key} className="inline-flex items-center gap-1.5">
                  <span className={cn('h-2.5 w-2.5 rounded-full', URGENCY[key].dot)} />
                  {URGENCY[key].label}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-2" data-testid="rfp-timeline">
            {events.map((group) => {
              const style = tone(group.urgency)
              const selected = date === group.date
              return (
                <button
                  key={group.date}
                  type="button"
                  onClick={() => toggleDate(group.date)}
                  aria-pressed={selected}
                  className={cn(
                    'w-44 shrink-0 rounded-2xl border p-3 text-left transition',
                    selected ? 'border-brand-orange bg-orange-50' : cn(style.border, 'bg-white hover:bg-slate-50'),
                  )}
                >
                  <span className={cn('mb-2 block h-1.5 rounded-full', style.bar)} />
                  <span className={cn('block text-lg font-semibold tabular-nums leading-none', style.text)}>{daysLeftLabel(group.daysLeft)}</span>
                  <span className="mt-1 block text-xs font-bold text-slate-800">{formatWeekday(group.date)}</span>
                  <ul className="mt-2 space-y-1">
                    {group.items.map((item) => (
                      <li key={item.id} className="text-[11px] leading-4 text-slate-600">
                        <span className="font-semibold text-slate-800">{item.shortName}</span>
                        {' · '}
                        {item.label}
                        {item.timeLabel ? ` · ${item.timeLabel}` : ''}
                      </li>
                    ))}
                  </ul>
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCalendarStart((month) => shiftMonth(month, -1))}
              disabled={calendarStart <= '2026-12'}
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              Previous months
            </button>
            <button
              type="button"
              onClick={() => setCalendarStart((month) => shiftMonth(month, 1))}
              disabled={shiftMonth(calendarStart, 1) > calendarLast}
              data-testid="rfp-calendar-next"
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-40"
            >
              Next months
            </button>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2" data-testid="rfp-calendar">
            {calendarMonths.map((yearMonth) => {
              const expected = expectedByMonth.get(yearMonth) || []
              return (
              <div key={yearMonth}>
                <h3 className="mb-1 text-sm font-semibold text-slate-800">{formatMonth(yearMonth)}</h3>
                {expected.length ? (
                  <p className="mb-2 text-xs font-medium text-slate-400" data-testid="rfp-expected-marker">
                    Expected · {expected.map((lead) => lead.shortName).join(', ')}
                  </p>
                ) : <span className="mb-2 block" />}
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1">
                  {monthMatrix(yearMonth).map((iso, index) => {
                    if (!iso) return <div key={`${yearMonth}-empty-${index}`} />
                    const group = eventsByDate.get(iso)
                    const style = group ? tone(group.urgency) : null
                    const selected = date === iso
                    const dayNumber = Number(iso.slice(-2))
                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={!group}
                        onClick={() => toggleDate(iso)}
                        aria-pressed={selected}
                        aria-label={group ? `${formatRfpDate(iso)}, ${group.items.length} deadlines` : formatRfpDate(iso)}
                        className={cn(
                          'flex h-11 flex-col items-center justify-center rounded-lg text-xs disabled:opacity-100',
                          selected && 'bg-brand-orange font-semibold text-white',
                          !selected && iso === today && 'ring-2 ring-brand-orange',
                          !selected && style && cn(style.soft, style.text, 'font-semibold'),
                          !group && 'text-slate-400',
                        )}
                      >
                        <span>{dayNumber}</span>
                        {group ? <span className={cn('mt-0.5 h-1.5 w-1.5 rounded-full', selected ? 'bg-white' : style.dot)} /> : null}
                      </button>
                    )
                  })}
                </div>
              </div>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="rfp-list-title" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="rfp-list-title" className="text-base font-semibold text-slate-900">
              Open solicitations
              <span className="ml-2 text-sm font-medium text-slate-500" data-testid="rfp-open-count">{open.length} {open.length === 1 ? 'RFP' : 'RFPs'}</span>
            </h2>
            {filtersActive ? (
              <button
                type="button"
                onClick={() => { setFit('all'); setStatus('all'); setState('all'); setWorkType('all'); setSector('all'); setDate('') }}
                className="h-9 rounded-full px-3 text-sm font-semibold text-slate-600 hover:bg-white"
              >
                Clear filters
              </button>
            ) : null}
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-6">
            <SectorFilter value={sector} counts={sectorCounts} onChange={setSector} />
            <WorkTypeFilter value={workType} counts={workTypeCounts} onChange={setWorkType} />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <FilterSelect label="Fit" value={fit} onChange={setFit} testId="rfp-filter-fit">
              <option value="all">All fits</option>
              {fits.map((value) => <option key={value} value={value}>{value} of 5</option>)}
            </FilterSelect>
            <FilterSelect label="Status" value={status} onChange={setStatus} testId="rfp-filter-status">
              <option value="all">All statuses</option>
              {RFP_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
            </FilterSelect>
            <FilterSelect label="State" value={state} onChange={setState} testId="rfp-filter-state">
              <option value="all">All states</option>
              {states.map((value) => <option key={value} value={value}>{value}</option>)}
            </FilterSelect>
          </div>
          {date ? (
            <p className="text-sm font-semibold text-slate-700">Showing deadlines on {formatRfpDate(date)}.</p>
          ) : null}

          {open.length ? (
            <>
              <div className="space-y-3 md:hidden">
                {open.map((rfp) => (
                  <RfpCard
                    key={rfp.id}
                    rfp={rfp}
                    onStatus={changeStatus}
                    onDate={changeDate}
                    onStep={toggleStep}
                    saveError={saveErrors[rfp.id]}
                  />
                ))}
              </div>
              <div className="hidden min-w-0 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
                <table className="w-full min-w-[1960px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      {COLUMNS.map((column) => {
                        const active = sortKey === column.key
                        const header = (
                          <th key={column.key} scope="col" aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-3 py-3 font-semibold', column.key === 'agency' && 'sticky left-0 z-10 bg-slate-50 shadow-[1px_0_0_0_rgb(226,232,240)]')}>
                            <button type="button" onClick={() => toggleSort(column.key)} className="inline-flex items-center gap-1">
                              {column.label}
                              <span aria-hidden="true">{active ? (sortDir === 'asc' ? '↑' : '↓') : ''}</span>
                            </button>
                          </th>
                        )
                        if (column.key !== 'agency') return header
                        return [
                          header,
                          <th key="value" scope="col" className="min-w-[18rem] px-3 py-3 font-semibold">Est. Value</th>,
                        ]
                      })}
                      <th scope="col" className="px-3 py-3 font-semibold">Date submitted</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Sign-off</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Folder</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Contact</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Portal</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Registrations</th>
                      <th scope="col" className="px-3 py-3 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {open.map((rfp) => (
                      <tr key={rfp.id} data-testid="rfp-row" data-rfp-id={rfp.id} className="border-t border-slate-100 align-top">
                        <td className="sticky left-0 z-10 bg-white px-3 py-3 font-semibold text-slate-900 shadow-[1px_0_0_0_rgb(241,245,249)]">{rfp.agency}</td>
                        <td className="min-w-[18rem] max-w-sm px-3 py-3"><ValueBlock value={rfp.value} /></td>
                        <td className="max-w-xs px-3 py-3">
                          <span className="font-medium text-slate-900">{rfp.title}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            <SectorLabel rfp={rfp} />
                            <WorkTypeLabel rfp={rfp} />
                            <PlatformLabel rfp={rfp} />
                          </span>
                          <span className="mt-1 line-clamp-3 text-xs leading-5 text-slate-500" title={rfp.scope}>{rfp.scope}</span>
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-700">{rfp.state}</td>
                        <td className="px-3 py-3 font-mono text-xs text-slate-700">{rfp.solicitationNumber}</td>
                        <td className="px-3 py-3"><DueBlock rfp={rfp} /></td>
                        <td className="px-3 py-3"><DaysBadge rfp={rfp} /></td>
                        <td className="px-3 py-3"><FitMeter fit={rfp.fit} /></td>
                        <td className="px-3 py-3"><StatusSelect rfp={rfp} onChange={changeStatus} /></td>
                        <td className="min-w-[11rem] px-3 py-3"><DateSubmittedField rfp={rfp} onChange={changeDate} /></td>
                        <td className="min-w-[16rem] max-w-[18rem] px-3 py-3">
                          <SignOffChecklist rfp={rfp} onToggle={toggleStep} error={saveErrors[rfp.id]} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3"><DriveFolderLink rfp={rfp} /></td>
                        <td className="min-w-[16rem] px-3 py-3"><ContactLines contact={rfp.contact} /></td>
                        <td className="px-3 py-3"><PortalLink url={rfp.url} /></td>
                        <td className="min-w-[8rem] px-3 py-3"><RegistrationChips items={rfp.registrations} /></td>
                        <td className="max-w-xs px-3 py-3 text-xs leading-5 text-slate-600" title={rfp.notes}><span className="line-clamp-4">{rfp.notes}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-sm text-slate-600">No open RFPs match these filters.</p>
          )}
        </section>

        <section aria-labelledby="rfp-expected-title" className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 shadow-sm" data-testid="rfp-expected">
          <h2 id="rfp-expected-title" className="text-base font-semibold text-slate-900">
            Expected in 2027 (not yet posted)
            <span className="ml-2 text-sm font-medium text-slate-500">{expectedRfps.length}</span>
          </h2>
          <p className="mt-1 text-sm text-slate-500">Leads from prior solicitations. These are not posted deadlines.</p>
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {expectedRfps.map((lead) => (
              <li key={lead.id} data-testid="rfp-expected-card" className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{lead.agency}</p>
                    <p className="mt-1 text-sm text-slate-600">{lead.title}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600">{lead.confidence}</span>
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-500">{formatExpectedWindow(lead.expectedMonth)}</p>
                <a href={lead.priorUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block break-words text-sm font-semibold text-[#1644ED] hover:underline">
                  {lead.priorSolicitation}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <details className="rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="rfp-closed">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-slate-800">
            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-slate-400" aria-hidden="true" />
            Closed
            <span className="ml-2 font-medium text-slate-500">{closed.length}</span>
            <span className="mt-1 block text-xs font-normal text-slate-500">Past-due solicitations move here on their own.</span>
          </summary>
          <div className="space-y-3 border-t border-slate-100 px-4 py-4">
            {closed.length ? closed.map((rfp) => (
              <article key={rfp.id} data-testid="rfp-closed-card" data-rfp-id={rfp.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{rfp.agency}</h3>
                    <p className="text-sm text-slate-600">{rfp.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <SectorLabel rfp={rfp} />
                      <WorkTypeLabel rfp={rfp} />
                      <PlatformLabel rfp={rfp} />
                    </div>
                  </div>
                  <DaysBadge rfp={rfp} />
                </div>
                <div className="mt-3">
                  <ValueBlock value={rfp.value} />
                </div>
                <div className="mt-3">
                  <DueBlock rfp={rfp} />
                </div>
                <div className="mt-3 flex flex-wrap items-start gap-3">
                  <StatusSelect rfp={rfp} onChange={changeStatus} />
                  <div className="min-w-[11rem] max-w-full flex-1">
                    <DateSubmittedField rfp={rfp} onChange={changeDate} />
                  </div>
                </div>
                <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                  <SignOffChecklist rfp={rfp} onToggle={toggleStep} error={saveErrors[rfp.id]} />
                </div>
                <div className="mt-2"><PortalLink url={rfp.url} /></div>
                <div className="mt-3"><DriveFolderLink rfp={rfp} /></div>
              </article>
            )) : <p className="text-sm text-slate-500">Nothing is past due.</p>}
          </div>
        </details>
      </div>
    </div>
  )
}

function Kpi({ label, value, hint, testId, accent = 'slate' }) {
  const bar = {
    slate: 'bg-slate-900',
    red: 'bg-red-500',
    orange: 'bg-brand-orange',
    blue: 'bg-brand-blue',
  }[accent]
  return (
    <article className="flex h-full min-h-[132px] min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid={testId}>
      <span className={cn('mb-3 block h-1 w-10 rounded-full', bar)} />
      <p className="truncate text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 truncate text-3xl font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
      {hint ? <p className="mt-auto pt-3 text-[11px] leading-4 text-slate-500">{hint}</p> : null}
    </article>
  )
}
