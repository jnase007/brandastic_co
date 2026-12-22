import { useEffect, useMemo, useRef, useState } from 'react'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import { ExternalLink, GripVertical, Pencil, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import {
  formatHoursUsed,
  hoursAreOverAllocated,
  hoursBarFillPercent,
  hoursBarTone,
  hoursForRosterRow,
} from '../lib/brandCareHours'
import { jiraLinkForRosterRow } from '../lib/brandCareJira'
import {
  applyPatch,
  assigneePills,
  blankRosterRow,
  brandCareApiForPage,
  errorMessage,
  forgetStaleRosterStorage,
  insertRowAt,
  moveRow,
  renewalTone,
  rollbackPatch,
  seedRosterRows,
  sortOrderForNewClient,
  uiPatchToDb,
} from '../lib/brandCareRoster'
import { cachedProfitability, fetchProfitability, staleProfitability } from '../lib/profitabilityCache'
import './brand-care.css'

const ROLES = [
  { key: 'marketingManager', label: 'Marketing Manager' },
  { key: 'accountSpecialist', label: 'Account Specialist' },
  { key: 'coordinator', label: 'Marketing Coordinator' },
  { key: 'paidMedia', label: 'Paid Media' },
  { key: 'seo', label: 'SEO' },
  { key: 'design', label: 'Design' },
]

const BILLING = [
  { key: 'jira', label: 'Jira Project ID', placeholder: 'Jira Project ID', width: 'min-w-[150px]' },
  { key: 'allocated', label: 'Allocated Hours', placeholder: 'Allocated hours', width: 'min-w-[140px]' },
  { key: 'rate', label: 'Billable Rate', placeholder: 'Billable rate', width: 'min-w-[130px]' },
]

function previewProfitData() {
  if (typeof window === 'undefined') return null
  return window.__BRAND_CARE_E2E_PROFIT__ || null
}

const HEAD = 'sticky top-0 z-30 whitespace-nowrap border border-slate-600 bg-slate-800 px-3 py-3 text-left font-medium text-white'
const GROUP = 'brand-care-group-start'

/* Index 0, 2, 4… are white. Index 1, 3, 5… are slate-50. Hover is opaque blue-50 so sticky cells match the row. */
const ROW_HOVER = 'group-hover:bg-blue-50 dark:group-hover:bg-slate-700'
const ROW_SURFACE = [
  `bg-white dark:bg-slate-800 ${ROW_HOVER}`,
  `bg-slate-50 dark:bg-slate-900 ${ROW_HOVER}`,
]

function rowSurface(index) {
  return index % 2 === 0 ? ROW_SURFACE[0] : ROW_SURFACE[1]
}

function renewalTitle(value) {
  const tone = renewalTone(value)
  if (tone === 'past') return 'Past due. Click to edit'
  if (tone === 'soon') return 'Due within 60 days. Click to edit'
  return 'Click to edit'
}

function RenewalValue({ value }) {
  const tone = renewalTone(value)
  if (tone === 'past') {
    return (
      <span data-renewal-tone="past" className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
        {value}
      </span>
    )
  }
  if (tone === 'soon') {
    return (
      <span data-renewal-tone="soon" className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
        {value}
      </span>
    )
  }
  return (
    <span data-renewal-tone="neutral" className="font-medium text-slate-800 dark:text-slate-100">
      {value}
    </span>
  )
}

function HoursUsedBar({ hours }) {
  const fill = hoursBarFillPercent(hours)
  const tone = hoursBarTone(hours)
  if (fill == null || !tone) return null
  const rounded = Math.round(fill * 10) / 10
  return (
    <div
      className="brand-care-hours-track"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fill)}
      aria-label={tone === 'over' ? 'Over allocated hours this month' : 'Hours used this month'}
      data-hours-bar={tone}
      data-hours-bar-fill={String(rounded)}
    >
      <div className={`brand-care-hours-fill ${tone}`} style={{ width: `${fill}%` }} />
    </div>
  )
}

function HoursUsedCell({ hours, loading }) {
  if (loading) {
    return <span data-hours-used="loading" className="px-2 py-2 text-slate-500 dark:text-slate-400">…</span>
  }
  if (!hours) {
    return <span data-hours-used="missing" className="px-2 py-2 text-slate-500 dark:text-slate-400">—</span>
  }
  const label = formatHoursUsed(hours)
  const over = hoursAreOverAllocated(hours)
  return (
    <div className="brand-care-hours-used">
      {over ? (
        <span
          data-hours-used="over"
          title="Logged hours are over this month's allocation"
          className="inline-flex w-fit items-center rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
        >
          {label}
        </span>
      ) : (
        <span data-hours-used="ok" className="font-medium text-slate-800 dark:text-slate-100">
          {label}
        </span>
      )}
      <HoursUsedBar hours={hours} />
    </div>
  )
}

function Cell({ value, multiline, onSave, placeholder, renderValue, title = 'Click to edit' }) {
  const [on, setOn] = useState(false)
  const [draft, setDraft] = useState(value || '')

  useEffect(() => {
    if (!on) setDraft(value || '')
  }, [value, on])

  const save = () => {
    setOn(false)
    if ((draft || '') !== (value || '')) onSave(draft)
  }

  if (on) {
    const cls = 'w-full rounded-md border border-[#1644ED] bg-white px-2 py-1 text-sm text-slate-900'
    if (multiline) {
      return (
        <textarea
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setDraft(value || '')
              setOn(false)
            }
          }}
          className={`${cls} min-h-[88px]`}
        />
      )
    }
    return (
      <input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            save()
          }
          if (event.key === 'Escape') {
            setDraft(value || '')
            setOn(false)
          }
        }}
        className={cls}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setOn(true)}
      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-2 text-left hover:border-dashed hover:border-slate-300"
      title={title}
    >
      {value && renderValue ? renderValue(value) : null}
      {value && !renderValue ? (
        <span className={multiline ? 'whitespace-pre-wrap text-slate-700' : 'font-medium'}>{value}</span>
      ) : null}
      {!value ? (
        <span className="text-slate-400">{placeholder || 'Click to add'}</span>
      ) : null}
    </button>
  )
}

function JiraProjectCell({ value, href, onSave }) {
  const [on, setOn] = useState(false)
  const [draft, setDraft] = useState(value || '')

  useEffect(() => {
    if (!on) setDraft(value || '')
  }, [value, on])

  const save = () => {
    setOn(false)
    if ((draft || '') !== (value || '')) onSave(draft)
  }

  if (on) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            save()
          }
          if (event.key === 'Escape') {
            setDraft(value || '')
            setOn(false)
          }
        }}
        className="w-full rounded-md border border-[#1644ED] bg-white px-2 py-1 text-sm text-slate-900"
        aria-label="Jira Project ID"
      />
    )
  }

  const id = (value || '').trim()
  if (!id) {
    return (
      <button
        type="button"
        onClick={() => setOn(true)}
        className="w-full rounded-lg border border-transparent bg-transparent px-2 py-2 text-left hover:border-dashed hover:border-slate-300"
        title="Click to edit"
      >
        <span className="text-slate-400">Jira Project ID</span>
      </button>
    )
  }

  return (
    <div className="brand-care-jira">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-jira-link={id}
          className="brand-care-jira-link"
          title="Open Jira project"
        >
          {id}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </a>
      ) : (
        <span className="px-1.5 py-1 font-medium">{id}</span>
      )}
      <button
        type="button"
        onClick={() => setOn(true)}
        className="brand-care-jira-edit"
        title="Edit Jira Project ID"
        aria-label="Edit Jira Project ID"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

function PersonCell({ value, onSave }) {
  const [on, setOn] = useState(false)
  const [draft, setDraft] = useState(value || '')

  useEffect(() => {
    if (!on) setDraft(value || '')
  }, [value, on])

  if (on) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          setOn(false)
          if ((draft || '') !== (value || '')) onSave(draft)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'Escape') {
            setDraft(value || '')
            setOn(false)
          }
        }}
        className="h-9 w-full rounded-md border border-[#1644ED] bg-white px-2 text-sm text-slate-900"
      />
    )
  }

  const name = (value || '').trim()
  const pills = assigneePills(name)
  return (
    <button
      type="button"
      onClick={() => setOn(true)}
      className="flex w-full flex-wrap items-center gap-1 bg-transparent text-left"
      title="Click to edit"
      aria-label={name || undefined}
    >
      {pills.length ? pills.map((pill, index) => (
        <span
          key={`${pill.label}-${index}`}
          data-assignee={pill.label}
          data-assignee-tone={pill.tone}
          className={`inline-flex max-w-[150px] items-center rounded-full border px-2.5 py-1 text-xs font-medium ${pill.className}`}
        >
          {pill.label}
        </span>
      )) : (
        <span className="inline-flex rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-400">+ Assign</span>
      )}
    </button>
  )
}

export default function BrandCare({ preview = false }) {
  const { user } = useAuth()
  const userIdRef = useRef(user?.id ?? null)
  userIdRef.current = user?.id ?? null
  const aliveRef = useRef(true)
  const [loadId, setLoadId] = useState(0)
  const resolved = brandCareApiForPage({
    preview,
    client: supabase,
    getUserId: () => userIdRef.current,
  })
  const mode = resolved.mode
  const [loading, setLoading] = useState(() => mode !== 'seed')
  const [loadError, setLoadError] = useState('')
  const [rows, setRows] = useState(() => {
    forgetStaleRosterStorage()
    return mode === 'seed' ? seedRosterRows() : []
  })
  const [q, setQ] = useState('')
  const [pendingRemove, setPendingRemove] = useState(null)
  const [saveState, setSaveState] = useState({ status: 'idle', message: '' })
  const [profitData, setProfitData] = useState(() => previewProfitData() || (!preview ? cachedProfitability() || staleProfitability() : null))
  const [hoursLoading, setHoursLoading] = useState(() => !preview && !previewProfitData() && !cachedProfitability() && !staleProfitability())
  const rowsRef = useRef(rows)
  const qRef = useRef(q)
  const modeRef = useRef(mode)
  const apiRef = useRef(resolved.api)
  rowsRef.current = rows
  qRef.current = q
  modeRef.current = mode
  apiRef.current = resolved.api

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  useEffect(() => {
    forgetStaleRosterStorage()
    let cancelled = false
    const next = brandCareApiForPage({
      preview,
      client: supabase,
      getUserId: () => userIdRef.current,
    })
    apiRef.current = next.api
    if (next.mode === 'seed' || !next.api) {
      setRows(seedRosterRows())
      setLoading(false)
      setLoadError('')
      return undefined
    }
    setLoading(true)
    setLoadError('')
    next.api.load()
      .then((data) => {
        if (cancelled || !aliveRef.current) return
        setRows(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch((error) => {
        if (cancelled || !aliveRef.current) return
        setRows([])
        setLoadError(errorMessage(error, 'Could not load Brand Care'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [loadId, preview])

  useEffect(() => {
    const injected = previewProfitData()
    if (injected) {
      setProfitData(injected)
      setHoursLoading(false)
      return undefined
    }
    if (preview) {
      setProfitData(null)
      setHoursLoading(false)
      return undefined
    }
    let cancelled = false
    const cached = cachedProfitability() || staleProfitability()
    if (cached) {
      setProfitData(cached)
      setHoursLoading(false)
    } else {
      setHoursLoading(true)
    }
    fetchProfitability()
      .then((body) => {
        if (cancelled || !aliveRef.current) return
        setProfitData(body)
        setHoursLoading(false)
      })
      .catch(() => {
        if (cancelled || !aliveRef.current) return
        const fallback = cachedProfitability() || staleProfitability()
        setProfitData(fallback)
        setHoursLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [preview])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) => Object.values(row).join(' ').toLowerCase().includes(term))
  }, [rows, q])

  const statusLabel = mode === 'seed'
    ? 'Offline preview'
    : saveState.status === 'saving'
      ? 'Saving…'
      : saveState.status === 'saved'
        ? 'Saved'
        : saveState.status === 'error'
          ? saveState.message
          : ''

  const persist = (work, { onError, onSuccess } = {}) => {
    const api = apiRef.current
    if (modeRef.current !== 'remote' || !api) return
    setSaveState({ status: 'saving', message: '' })
    work(api)
      .then((result) => {
        if (!aliveRef.current) return
        onSuccess?.(result)
        setSaveState({ status: 'saved', message: '' })
      })
      .catch((error) => {
        if (!aliveRef.current) return
        onError?.(error)
        setSaveState({ status: 'error', message: errorMessage(error, 'Could not save Brand Care') })
      })
  }

  const update = (id, patch) => {
    const previous = rowsRef.current.find((row) => row.id === id)
    setRows((list) => applyPatch(list, id, patch))
    if (Object.keys(uiPatchToDb(patch)).length === 0) return
    persist((api) => api.update(id, patch), {
      onError: () => setRows((list) => rollbackPatch(list, id, patch, previous)),
    })
  }

  const addClient = () => {
    const sortOrder = sortOrderForNewClient(rowsRef.current)
    const draft = blankRosterRow(sortOrder)
    if (modeRef.current !== 'remote' || !apiRef.current) {
      setRows((list) => [{ ...draft, id: `local-${Date.now()}` }, ...list])
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setSaveState({ status: 'saving', message: '' })
    apiRef.current.insert(draft)
      .then((created) => {
        if (!aliveRef.current) return
        setRows((list) => [created, ...list])
        setSaveState({ status: 'saved', message: '' })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
      .catch((error) => {
        if (!aliveRef.current) return
        setSaveState({ status: 'error', message: errorMessage(error, 'Could not add that client') })
      })
  }

  const removeClient = (id) => {
    const previous = rowsRef.current
    const index = previous.findIndex((row) => row.id === id)
    const removed = previous[index]
    setPendingRemove(null)
    if (!removed) return
    setRows((list) => list.filter((row) => row.id !== id))
    persist((api) => api.remove(id), {
      onError: () => setRows((list) => insertRowAt(list, removed, index)),
    })
  }

  const onDragEnd = (result) => {
    if (!result.destination || result.destination.index === result.source.index || qRef.current.trim()) return
    const previous = rowsRef.current
    const next = moveRow(previous, result.source.index, result.destination.index)
    setRows(next)
    persist((api) => api.reorder(next), {
      onError: () => setRows(previous),
    })
  }

  return (
    <div className="px-4 py-6 sm:px-6">
      <PageHeader
        title="Brand Care"
        description="Click any cell to edit. Add a client when you need a new row."
        actions={
          <button
            type="button"
            onClick={addClient}
            disabled={loading || Boolean(loadError)}
            className="rounded-lg bg-[#1644ED] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            Add client
          </button>
        }
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search clients…"
          className="h-10 w-full max-w-sm rounded-lg border px-3 text-sm"
        />
        {loading ? null : (
          <p data-testid="brand-care-count" className="text-sm text-muted-foreground">{visible.length} clients</p>
        )}
        {statusLabel ? (
          <p
            data-testid="brand-care-status"
            aria-live="polite"
            className={`text-sm ${saveState.status === 'error' && mode !== 'seed' ? 'text-red-700' : 'text-slate-500'}`}
          >
            {statusLabel}
          </p>
        ) : null}
      </div>
      {loading ? (
        <div data-testid="brand-care-loading" className="mt-4 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
          Loading Brand Care…
        </div>
      ) : null}
      {!loading && loadError ? (
        <div
          data-testid="brand-care-load-error"
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            data-testid="brand-care-retry"
            onClick={() => setLoadId((value) => value + 1)}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold text-red-700"
          >
            Retry
          </button>
        </div>
      ) : null}
      {!loading && !loadError ? (
      <div className="mt-4 max-h-[calc(100vh-220px)] overflow-auto rounded-2xl border border-slate-300 bg-white shadow-sm">
        <table className="brand-care-table w-full min-w-[2400px] border-separate border-spacing-0 text-sm">
          <thead className="brand-care-sticky-head sticky top-0 z-30 text-white">
            <tr>
              <th className="brand-care-sticky-gutter sticky left-0 top-0 z-40 w-10 border border-slate-600 bg-slate-800 px-2 py-3" />
              <th className="brand-care-sticky-client sticky top-0 z-40 whitespace-nowrap border border-slate-600 bg-slate-800 px-4 py-3 text-left font-medium shadow-[4px_0_8px_rgba(15,23,42,0.08)]">Client</th>
              <th className={`${HEAD} min-w-[170px]`}>Renewal Date</th>
              <th className={`${HEAD} min-w-[196px]`}>Hours Used (This Month)</th>
              <th className={HEAD}>What we manage</th>
              <th className={HEAD}>Hours by service</th>
              {ROLES.map((role, roleIndex) => (
                <th key={role.key} className={`${HEAD} ${roleIndex === 0 ? GROUP : ''}`}>{role.label}</th>
              ))}
              <th className={`${HEAD} ${GROUP}`}>Monday notes</th>
              {BILLING.map((column, columnIndex) => (
                <th key={column.key} className={`${HEAD} ${columnIndex === 0 ? GROUP : ''}`}>{column.label}</th>
              ))}
              <th className="sticky top-0 z-30 w-12 border border-slate-600 bg-slate-800 px-2 py-3" />
            </tr>
          </thead>
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="brand-care-rows" isDropDisabled={Boolean(q.trim())}>
              {(drop) => (
                <tbody ref={drop.innerRef} {...drop.droppableProps}>
                  {visible.map((row, index) => {
                    const surface = rowSurface(index)
                    return (
                      <Draggable key={row.id} draggableId={String(row.id)} index={index} isDragDisabled={Boolean(q.trim())}>
                        {(drag) => (
                          <tr ref={drag.innerRef} {...drag.draggableProps} className="group" data-testid="brand-care-row" data-client={row.client}>
                            <td className={`brand-care-sticky-gutter sticky left-0 z-20 border border-slate-300 px-1 py-2 text-center ${surface}`}>
                              <button type="button" {...drag.dragHandleProps} className="inline-flex cursor-grab rounded p-1 text-slate-400 hover:text-slate-700" title="Drag to reorder" aria-label="Drag to reorder">
                                <GripVertical className="h-4 w-4" />
                              </button>
                            </td>
                            <td className={`brand-care-sticky-client sticky z-20 min-w-[160px] border border-slate-300 px-2 py-2 font-semibold shadow-[4px_0_8px_rgba(15,23,42,0.08)] ${surface}`}>
                              <Cell value={row.client} onSave={(value) => update(row.id, { client: value })} placeholder="Client name" />
                            </td>
                            <td className={`min-w-[170px] border border-slate-300 px-2 py-2 ${surface}`}>
                              <Cell
                                value={row.renewal}
                                onSave={(value) => update(row.id, { renewal: value })}
                                placeholder="M/D/YYYY or MTM"
                                renderValue={(value) => <RenewalValue value={value} />}
                                title={renewalTitle(row.renewal)}
                              />
                            </td>
                            <td className={`min-w-[196px] border border-slate-300 px-2 py-2 ${surface}`}>
                              <HoursUsedCell hours={hoursForRosterRow(row, profitData)} loading={hoursLoading} />
                            </td>
                            <td className={`min-w-[220px] border border-slate-300 px-2 py-2 ${surface}`}>
                              <Cell multiline value={row.services} onSave={(value) => update(row.id, { services: value })} placeholder="What we manage" />
                            </td>
                            <td className={`min-w-[170px] border border-slate-300 px-2 py-2 ${surface}`}>
                              <Cell multiline value={row.hours} onSave={(value) => update(row.id, { hours: value })} placeholder="Hours by service" />
                            </td>
                            {ROLES.map((role, roleIndex) => (
                              <td key={role.key} className={`min-w-[130px] border border-slate-300 px-2 py-2 ${surface} ${roleIndex === 0 ? GROUP : ''}`}>
                                <PersonCell value={row[role.key]} onSave={(value) => update(row.id, { [role.key]: value })} />
                              </td>
                            ))}
                            <td className={`min-w-[220px] border border-slate-300 px-2 py-2 ${surface} ${GROUP}`}>
                              <Cell multiline value={row.monday} onSave={(value) => update(row.id, { monday: value })} placeholder="Monday notes" />
                            </td>
                            {BILLING.map((column, columnIndex) => (
                              <td key={column.key} className={`${column.width} border border-slate-300 px-2 py-2 ${surface} ${columnIndex === 0 ? GROUP : ''}`}>
                                {column.key === 'jira' ? (
                                  <JiraProjectCell
                                    value={row.jira}
                                    href={jiraLinkForRosterRow(row, profitData)?.href || ''}
                                    onSave={(value) => update(row.id, { jira: value })}
                                  />
                                ) : (
                                  <Cell
                                    value={row[column.key]}
                                    onSave={(value) => update(row.id, { [column.key]: value })}
                                    placeholder={column.placeholder}
                                    renderValue={column.key === 'renewal' ? (value) => <RenewalValue value={value} /> : undefined}
                                    title={column.key === 'renewal' ? renewalTitle(row.renewal) : 'Click to edit'}
                                  />
                                )}
                              </td>
                            ))}
                            <td className={`border border-slate-300 px-2 py-2 text-center ${surface}`}>
                              <button
                                type="button"
                                onClick={() => setPendingRemove(row)}
                                className="inline-flex rounded-md p-2 text-red-600 hover:bg-red-50"
                                title="Remove client"
                                aria-label="Remove client"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        )}
                      </Draggable>
                    )
                  })}
                  {drop.placeholder}
                </tbody>
              )}
            </Droppable>
          </DragDropContext>
        </table>
      </div>
      ) : null}
      {pendingRemove ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <p className="text-base font-semibold">Are you sure you want to remove this?</p>
            <p className="mt-2 text-sm text-slate-600">{pendingRemove.client || 'This client'}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setPendingRemove(null)} className="rounded-lg border px-3 py-2 text-sm">Cancel</button>
              <button type="button" onClick={() => removeClient(pendingRemove.id)} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white">Remove</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
