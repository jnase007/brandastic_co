import { useMemo, useState } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { cn } from '../lib/utils'
import {
  SALVIN_YS_PRESET,
  applySalvinYsPreset,
  changeStartMonth,
  cutAmount,
  defaultStartMonth,
  excludedCashSummary,
  isSalvinOrYs,
  lastMonthAtCurrent,
  makePlan,
  money,
  monthLabel,
  monthOptions,
  parseMoney,
  planIsActive,
  presetImpact,
  previousMonth,
  resolvedPlan,
  salvinYsPresetIsOn,
  splitCashForecastClients,
  summarizePlan,
  withCommas,
} from '../lib/scenarioClients'

const selectClass =
  'mt-1 flex h-11 w-full min-w-[9.5rem] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2'

function MonthSelect({ id, label, value, options, onChange, allowBlank = false, blankLabel = 'Staying' }) {
  return (
    <label className="block min-w-[9.5rem] flex-1 text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor={id}>
      {label}
      <select id={id} className={selectClass} value={value || ''} onChange={(event) => onChange(event.target.value)}>
        {allowBlank ? <option value="">{blankLabel}</option> : null}
        {options.map((option) => (
          <option key={option.key} value={option.key}>{option.label}</option>
        ))}
      </select>
    </label>
  )
}

function ActionButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-10 rounded-full px-3 text-sm font-semibold',
        active ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
      )}
    >
      {children}
    </button>
  )
}

function rateLabel(client) {
  const rate = Number(client?.rate)
  if (Number.isFinite(rate) && rate > 0) return `${money(rate)}/hr`
  if (client?.rateLabel) return client.rateLabel
  return '—'
}

function hoursLabel(client) {
  const hours = Number(client?.hours)
  if (Number.isFinite(hours) && hours > 0) return `${hours} hrs`
  return '—'
}

export default function ScenarioClientsEditor({
  clients,
  clientPlans,
  clientEnds,
  setClientPlans,
  setClientEnds,
  horizon,
  cashExclusions,
  onExcludeClient,
  onIncludeClient,
}) {
  const [draftStarts, setDraftStarts] = useState({})
  const [gapOpen, setGapOpen] = useState({})
  const [excludedOpen, setExcludedOpen] = useState(true)
  const { included, excluded } = splitCashForecastClients(clients, cashExclusions)
  const excludedSummary = excludedCashSummary(clients, cashExclusions)
  const fallbackStart = defaultStartMonth(horizon)
  const options = useMemo(() => {
    const extra = [SALVIN_YS_PRESET.startMonth, SALVIN_YS_PRESET.lastMonth]
    for (const client of included) {
      const plan = resolvedPlan(client.id, clientPlans, clientEnds)
      extra.push(plan.end, plan.nextFrom, draftStarts[client.id])
    }
    return monthOptions(horizon, extra)
  }, [included, clientPlans, clientEnds, draftStarts, horizon])

  const impact = presetImpact(included)
  const presetOn = salvinYsPresetIsOn(included, clientPlans, clientEnds)
  const missingPresetClients = impact.rows.length < 2

  function commit(nextPlans, nextEnds) {
    setClientPlans(nextPlans)
    setClientEnds(nextEnds)
  }

  function startMonthFor(client, plan) {
    return changeStartMonth(plan) || draftStarts[client.id] || fallbackStart
  }

  function applyPlan(client, nextAmount, startMonth, lastMonth) {
    const start = startMonth || startMonthFor(client, resolvedPlan(client.id, clientPlans, clientEnds))
    const plan = makePlan({
      startMonth: start,
      nextAmount: withCommas(nextAmount) || String(nextAmount ?? ''),
      lastMonth: lastMonth || previousMonth(start),
    })
    commit(
      { ...clientPlans, [client.id]: plan },
      { ...clientEnds, [client.id]: plan.end },
    )
    setDraftStarts((current) => ({ ...current, [client.id]: start }))
  }

  function resetClient(clientId) {
    const nextPlans = { ...clientPlans }
    const nextEnds = { ...clientEnds }
    delete nextPlans[clientId]
    delete nextEnds[clientId]
    commit(nextPlans, nextEnds)
    setGapOpen((current) => ({ ...current, [clientId]: false }))
  }

  function resetAllClients() {
    if (!window.confirm('Clear every client change on this scenario?')) return
    commit({}, {})
    setGapOpen({})
  }

  function togglePreset() {
    if (presetOn) {
      const nextPlans = { ...clientPlans }
      const nextEnds = { ...clientEnds }
      for (const client of included) {
        if (!isSalvinOrYs(client.name)) continue
        delete nextPlans[client.id]
        delete nextEnds[client.id]
      }
      commit(nextPlans, nextEnds)
      return
    }
    const applied = applySalvinYsPreset(included)
    commit(
      { ...clientPlans, ...applied.plans },
      { ...clientEnds, ...applied.ends },
    )
  }

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="border-b px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Clients</p>
            <p className="mt-1 text-sm text-slate-500">
              Baseline retainers come from the Brand Care roster. Monthly dollars use each client’s allocated hours times that client’s billable rate. Pick one month when a change starts. Last month at the current rate is the month before. Leave a row blank if they stay. Use Exclude to drop a non-paying or internal client from cash totals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className={cn(
                'bg-[#1644ED] text-white hover:bg-[#1236c4]',
                presetOn && 'bg-orange-500 hover:bg-orange-600',
              )}
              onClick={togglePreset}
              disabled={!impact.rows.length}
            >
              {presetOn ? 'Salvin & YS −70% is on' : 'Salvin & YS −70% (Apr 2027 · Email only)'}
            </Button>
            <Button type="button" variant="outline" onClick={resetAllClients}>
              Reset all
            </Button>
          </div>
        </div>
        {impact.rows.length ? (
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">Salvin & YS email-only math</p>
            <ul className="mt-2 space-y-1">
              {impact.rows.map((row) => (
                <li key={row.id} className="tabular-nums">
                  {row.name}: {money(row.current)} / mo now → {money(row.next)} / mo after a 70% cut
                </li>
              ))}
            </ul>
            <p className="mt-2 tabular-nums">
              Combined now {money(impact.current)} / mo ({money(impact.currentAnnual)} / year).
              After April 2027: {money(impact.next)} / mo ({money(impact.nextAnnual)} / year).
            </p>
            <p className="mt-1 font-medium tabular-nums text-slate-900">
              Impact: −{money(impact.monthlyDrop)} / mo · −{money(impact.annualDrop)} / year.
              March 2027 is the last month at the full rate.
            </p>
            {missingPresetClients ? (
              <p className="mt-2 text-amber-800">Could not find both Salvin and Young Surgical in the current client list.</p>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm text-amber-800">Salvin and Young Surgical are not in the current client list, so the preset cannot be applied.</p>
        )}
      </div>

      <div className="hidden gap-3 border-b bg-slate-50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:grid lg:grid-cols-[minmax(0,1.2fr)_90px_90px_110px_minmax(0,2fr)]">
        <p>Client</p>
        <p>Hours</p>
        <p>Billable rate</p>
        <p>Now / mo</p>
        <p>Scenario change</p>
      </div>

      {included.map((client) => {
        const plan = resolvedPlan(client.id, clientPlans, clientEnds)
        const active = planIsActive(plan)
        const startMonth = startMonthFor(client, plan)
        const lastMonth = lastMonthAtCurrent(plan) || previousMonth(startMonth)
        const current = Number(client.monthly) || 0
        const nextValue = active ? parseMoney(plan.nextAmount) : null
        const cut = active && current > 0 && nextValue != null ? Math.round((1 - nextValue / current) * 100) : null
        const showGap = Boolean(gapOpen[client.id] || (active && lastMonth && lastMonth !== previousMonth(startMonth)))
        const summary = summarizePlan(current, plan)

        return (
          <div
            key={client.id}
            className={cn(
              'border-t px-5 py-4',
              active && 'border-l-4 border-l-amber-400 bg-amber-50',
            )}
          >
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_90px_90px_110px_minmax(0,2fr)] lg:items-start">
              <div>
                <p className="font-medium text-slate-900">{client.name}</p>
                {summary ? (
                  <p className="mt-2 inline-flex max-w-full rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">
                    {summary}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Staying at the current amount</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Hours</p>
                <p className="tabular-nums text-slate-700">{hoursLabel(client)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Billable rate</p>
                <p className="tabular-nums text-slate-700">{rateLabel(client)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Now / mo</p>
                <p className="tabular-nums text-slate-700">{money(current)}</p>
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <ActionButton active={false} onClick={() => onExcludeClient?.(client.id)}>
                    Exclude
                  </ActionButton>
                  <ActionButton active={active && nextValue === 0} onClick={() => applyPlan(client, 0, startMonth, showGap ? lastMonth : previousMonth(startMonth))}>
                    Leaves ($0)
                  </ActionButton>
                  <ActionButton active={cut === 50} onClick={() => applyPlan(client, cutAmount(current, 50), startMonth, showGap ? lastMonth : previousMonth(startMonth))}>
                    −50%
                  </ActionButton>
                  <ActionButton active={cut === 70} onClick={() => applyPlan(client, cutAmount(current, 70), startMonth, showGap ? lastMonth : previousMonth(startMonth))}>
                    −70%
                  </ActionButton>
                  <ActionButton
                    active={active && nextValue !== 0 && cut !== 50 && cut !== 70}
                    onClick={() => {
                      const field = document.getElementById(`scenario-amount-${client.id}`)
                      field?.focus()
                      field?.select?.()
                    }}
                  >
                    Custom $
                  </ActionButton>
                  <ActionButton active={false} onClick={() => resetClient(client.id)}>
                    Reset / Staying
                  </ActionButton>
                </div>

                <div className="flex flex-wrap gap-3">
                  <MonthSelect
                    id={`scenario-start-${client.id}`}
                    label="Change starts"
                    value={active ? startMonth : (draftStarts[client.id] || '')}
                    options={options}
                    allowBlank
                    blankLabel="Pick a month"
                    onChange={(value) => {
                      setDraftStarts((currentDraft) => ({ ...currentDraft, [client.id]: value }))
                      if (!value) {
                        resetClient(client.id)
                        return
                      }
                      if (!active) return
                      applyPlan(
                        client,
                        plan.nextAmount === '' ? 0 : parseMoney(plan.nextAmount),
                        value,
                        gapOpen[client.id] ? lastMonth : previousMonth(value),
                      )
                    }}
                  />
                  <label className="block min-w-[12rem] flex-1 text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor={`scenario-amount-${client.id}`}>
                    New monthly amount
                    <Input
                      id={`scenario-amount-${client.id}`}
                      className="mt-1 h-11 w-full min-w-[12rem] text-base tabular-nums"
                      inputMode="decimal"
                      placeholder="Type a dollar amount"
                      value={active ? withCommas(plan.nextAmount) : ''}
                      onChange={(event) => {
                        const typed = event.target.value
                        if (!typed.trim()) {
                          resetClient(client.id)
                          return
                        }
                        applyPlan(client, typed, startMonth, showGap ? lastMonth : previousMonth(startMonth))
                      }}
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <p>
                    Last month at current rate:{' '}
                    <span className="font-semibold text-slate-900">{monthLabel(active ? lastMonth : previousMonth(startMonth)) || '—'}</span>
                  </p>
                  <button
                    type="button"
                    className="text-sm font-semibold text-[#1644ED]"
                    onClick={() => setGapOpen((currentOpen) => ({ ...currentOpen, [client.id]: !currentOpen[client.id] }))}
                  >
                    {showGap ? 'Hide last-month override' : 'Need a gap? Change last month'}
                  </button>
                </div>

                {showGap ? (
                  <MonthSelect
                    id={`scenario-last-${client.id}`}
                    label="Last month override"
                    value={lastMonth}
                    options={options}
                    onChange={(value) => {
                      if (!value) return
                      setGapOpen((currentOpen) => ({ ...currentOpen, [client.id]: true }))
                      if (!active) {
                        setDraftStarts((currentDraft) => ({ ...currentDraft, [client.id]: startMonth }))
                        return
                      }
                      applyPlan(client, plan.nextAmount === '' ? 0 : parseMoney(plan.nextAmount), startMonth, value)
                    }}
                  />
                ) : null}
              </div>
            </div>
          </div>
        )
      })}
      {!included.length && !excluded.length ? <p className="px-5 py-4 text-sm text-slate-500">No clients loaded.</p> : null}
      {!included.length && excluded.length ? (
        <p className="px-5 py-4 text-sm text-slate-500">Every Brand Care client is excluded from the cash forecast.</p>
      ) : null}

      {excluded.length ? (
        <div className="border-t bg-slate-50">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
            aria-expanded={excludedOpen}
            onClick={() => setExcludedOpen((open) => !open)}
          >
            <span>
              <span className="block text-sm font-semibold text-slate-900">Excluded from cash forecast (non-paying / internal)</span>
              <span className="mt-1 block text-sm text-slate-600">
                {excludedSummary.count} client{excludedSummary.count === 1 ? '' : 's'} · {money(excludedSummary.monthly)} / mo · {money(excludedSummary.annual)} / year kept out of projected revenue and ending cash
              </span>
            </span>
            <span className="text-sm font-semibold text-[#1644ED]">{excludedOpen ? 'Hide' : 'Show'}</span>
          </button>
          {excludedOpen ? (
            <div>
              <div className="hidden gap-3 border-t bg-slate-100 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:grid lg:grid-cols-[minmax(0,1.4fr)_90px_110px_120px_120px]">
                <p>Client</p>
                <p>Hours</p>
                <p>Billable rate</p>
                <p>Now / mo</p>
                <p>Cash forecast</p>
              </div>
              {excluded.map((client) => (
                <div key={client.id} className="border-t px-5 py-4">
                  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_90px_110px_120px_120px] lg:items-center">
                    <div>
                      <p className="font-medium text-slate-700">{client.name}</p>
                      <p className="mt-1 text-xs text-slate-500">Not counted in monthly revenue, net cash flow, or ending cash</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Hours</p>
                      <p className="tabular-nums text-slate-600">{hoursLabel(client)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Billable rate</p>
                      <p className="tabular-nums text-slate-600">{rateLabel(client)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Now / mo</p>
                      <p className="tabular-nums text-slate-600">{money(Number(client.monthly) || 0)}</p>
                    </div>
                    <div>
                      <ActionButton active={false} onClick={() => onIncludeClient?.(client.id)}>
                        Include
                      </ActionButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
