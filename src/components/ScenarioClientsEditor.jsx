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
        active ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
      )}
    >
      {children}
    </button>
  )
}

export default function ScenarioClientsEditor({
  clients,
  clientPlans,
  clientEnds,
  setClientPlans,
  setClientEnds,
  horizon,
}) {
  const [draftStarts, setDraftStarts] = useState({})
  const [gapOpen, setGapOpen] = useState({})
  const fallbackStart = defaultStartMonth(horizon)
  const options = useMemo(() => {
    const extra = [SALVIN_YS_PRESET.startMonth, SALVIN_YS_PRESET.lastMonth]
    for (const client of clients) {
      const plan = resolvedPlan(client.id, clientPlans, clientEnds)
      extra.push(plan.end, plan.nextFrom, draftStarts[client.id])
    }
    return monthOptions(horizon, extra)
  }, [clients, clientPlans, clientEnds, draftStarts, horizon])

  const impact = presetImpact(clients)
  const presetOn = salvinYsPresetIsOn(clients, clientPlans, clientEnds)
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
      for (const client of clients) {
        if (!isSalvinOrYs(client.name)) continue
        delete nextPlans[client.id]
        delete nextEnds[client.id]
      }
      commit(nextPlans, nextEnds)
      return
    }
    const applied = applySalvinYsPreset(clients)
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
              Pick one month when a change starts. Last month at the current rate is the month before. Leave a row blank if they stay.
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

      <div className="hidden gap-3 border-b bg-slate-50 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:grid lg:grid-cols-[minmax(0,1.3fr)_110px_minmax(0,2fr)]">
        <p>Client</p>
        <p>Now / mo</p>
        <p>Scenario change</p>
      </div>

      {clients.map((client) => {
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
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_110px_minmax(0,2fr)] lg:items-start">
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
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">Now / mo</p>
                <p className="tabular-nums text-slate-700">{money(current)}</p>
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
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
      {!clients.length ? <p className="px-5 py-4 text-sm text-slate-500">No clients loaded.</p> : null}
    </div>
  )
}
