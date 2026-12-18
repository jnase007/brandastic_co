import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Copy } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { cn } from '../lib/utils'
import { fetchLaborRates, fetchMonthlyOverhead } from '../lib/laborRates'
import { fetchProfitability } from '../lib/profitabilityCache'
import {
  ASSUMPTIONS,
  LANDING_MONTHLY,
  PHOTOSHOOTS,
  PRESETS,
  SERVICES,
  TEAM_RATES,
  blankItem,
  buildLines,
  buildProposalText,
  calculateEstimate,
  collectGuardrails,
  hrs,
  itemHours,
  liveAssumptions,
  mergeLiveTeam,
  money,
  money2,
  num,
  pct,
  rateOf,
  shortName,
} from '../lib/estimator'

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex h-11 w-11 shrink-0 items-center justify-center lg:h-6 lg:min-h-0 lg:w-11 lg:min-w-0"
    >
      <span
        className={cn(
          'relative h-6 w-11 rounded-full transition-colors',
          checked ? 'bg-brand-orange' : 'bg-slate-300'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'left-5' : 'left-0.5'
          )}
        />
      </span>
    </button>
  )
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
            value === option.value
              ? 'border-brand-orange bg-brand-orange text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:border-brand-orange/40'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function AssigneeSelect({ team, value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900"
    >
      {team.map((person) => (
        <option key={person.id} value={person.id}>
          {shortName(team, person.id)} · {money2(person.rate)}
        </option>
      ))}
    </select>
  )
}

function Accordion({ title, caption, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span>
          <span className="block text-base font-semibold text-slate-900">{title}</span>
          {caption ? <span className="mt-0.5 block text-sm text-slate-500">{caption}</span> : null}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open ? <div className="border-t border-slate-100 px-4 py-4">{children}</div> : null}
    </section>
  )
}

function Card({ title, caption, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {caption ? <p className="mt-1 text-sm text-slate-500">{caption}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function Estimator({ preview = false }) {
  const [preset, setPreset] = useState('growth')
  const [client, setClient] = useState('')
  const [lines, setLines] = useState(() => buildLines('growth'))
  const [items, setItems] = useState(() => [blankItem(1)])
  const [nextItemId, setNextItemId] = useState(2)
  const [team, setTeam] = useState(() => TEAM_RATES.map((p) => ({ ...p })))
  const [assumptions, setAssumptions] = useState({ ...ASSUMPTIONS })
  const [term, setTerm] = useState('annual')
  const [override, setOverride] = useState('')
  const [pmRole, setPmRole] = useState(ASSUMPTIONS.pmRole)
  const [copied, setCopied] = useState(false)
  const [dataNote, setDataNote] = useState('Using approved default rates until live people, overhead, and client hours load.')
  const [liveDefaults, setLiveDefaults] = useState({ team: TEAM_RATES.map((p) => ({ ...p })), assumptions: { ...ASSUMPTIONS } })

  useEffect(() => {
    const previous = document.title
    document.title = 'Pricing Estimator'
    return () => {
      document.title = previous
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.allSettled([fetchLaborRates(), fetchMonthlyOverhead(), fetchProfitability()]).then(([ratesResult, overheadResult, profitResult]) => {
      if (cancelled) return
      const rateRows = ratesResult.status === 'fulfilled' ? ratesResult.value?.rows : null
      const overheadValue = overheadResult.status === 'fulfilled' ? overheadResult.value?.monthlyOverhead : null
      const profit = profitResult.status === 'fulfilled' ? profitResult.value : null
      const hoursBase = Number(profit?.payingAllocatedHours)
      const profitOverhead = profit?.monthlyOverhead == null ? NaN : Number(profit.monthlyOverhead)
      const nextTeam = mergeLiveTeam(rateRows?.length ? rateRows : profit?.costRates)
      const nextAssumptions = liveAssumptions(ASSUMPTIONS, {
        monthlyOverhead: Number.isFinite(Number(overheadValue)) && overheadValue != null ? Number(overheadValue) : profitOverhead,
        hoursBase,
      })
      setTeam(nextTeam)
      setAssumptions((prev) => ({
        ...prev,
        monthlyOverhead: nextAssumptions.monthlyOverhead,
        hoursBase: nextAssumptions.hoursBase,
      }))
      setLiveDefaults({ team: nextTeam, assumptions: nextAssumptions })
      const bits = []
      bits.push(rateRows?.length || profit?.costRates?.length ? 'Live people rates' : 'Default people rates')
      bits.push(Number.isFinite(overheadValue) || Number.isFinite(profitOverhead) ? 'live overhead' : 'default overhead')
      bits.push(Number.isFinite(hoursBase) && hoursBase > 0 ? 'live active client hours' : 'default 738 client hours')
      setDataNote(bits.join(' · ') + '. Overhead already includes employer payroll taxes.')
    })
    return () => {
      cancelled = true
    }
  }, [])

  const applyPreset = (id) => {
    setPreset(id)
    setLines(buildLines(id))
    setOverride('')
  }

  const setLine = (id, patch) => setLines((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  const setItem = (id, patch) => setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  const addItem = () => {
    setItems((prev) => [...prev, blankItem(nextItemId)])
    setNextItemId((n) => n + 1)
  }
  const removeItem = (id) => setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : [blankItem(id)]))
  const setAssumption = (key, value) => setAssumptions((prev) => ({ ...prev, [key]: num(value) }))

  const calc = useMemo(
    () => calculateEstimate({ lines, items, team, assumptions, term, override, pmRole }),
    [lines, items, team, assumptions, term, override, pmRole]
  )
  const guardrails = collectGuardrails(lines)
  const belowFloor = calc.multi && calc.price < assumptions.floor
  const proposalText = buildProposalText({ client, calc, items })
  const categories = Array.from(new Set(SERVICES.map((s) => s.category)))

  const copyProposal = async () => {
    try {
      await navigator.clipboard.writeText(proposalText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const serviceList = (list) => (
    <div className="divide-y divide-slate-100">
      {list.map((s) => {
        const st = lines[s.id]
        const h = num(st.hours)
        const below = st.on && s.min != null && h < s.min
        const range = s.id === 'photoshoots' ? '' : 'Range ' + hrs(s.low) + ' / ' + hrs(s.typical) + ' / ' + hrs(s.high) + ' hrs (low / typical / high)'
        return (
          <div key={s.id} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <Toggle checked={st.on} onChange={(on) => setLine(s.id, { on })} label={s.name} />
            <div className="min-w-0 flex-1 basis-[200px]">
              <p className="text-sm font-medium text-slate-900">{s.name}</p>
              <p className="text-xs text-slate-500">
                {range}
                {s.hint ? (range ? ' · ' : '') + s.hint : ''}
              </p>
              {below ? <p className="mt-1 text-xs font-medium text-amber-700">Below {s.min} hr minimum</p> : null}
            </div>
            <div className="w-[84px] shrink-0">
              <Input type="number" value={st.hours} onChange={(e) => setLine(s.id, { hours: e.target.value })} aria-label={s.name + ' hours'} />
            </div>
            <div className="w-[72px] shrink-0 text-right text-sm tabular-nums text-slate-900">
              {st.on ? money(h * rateOf(team, st.role)) : '—'}
            </div>
            <div className="w-full min-w-0 sm:ml-auto sm:w-[190px] sm:shrink-0">
              <AssigneeSelect team={team} value={st.role} onChange={(role) => setLine(s.id, { role })} />
            </div>
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="min-h-full min-w-0 bg-[#f6f7fb]">
      <div
        className={cn(
          'sticky z-30 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur',
          preview ? 'top-0' : 'top-14'
        )}
        data-testid="estimator-summary"
      >
        <div className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="text-center">
            <p className="text-xs text-slate-500">Monthly price</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900" data-testid="estimator-price">{money(calc.price)}</p>
            <p className="text-xs text-slate-500">{term === 'annual' ? 'Annual agreement' : 'Month-to-month'}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Net margin</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900" data-testid="estimator-margin">{pct(calc.margin)}</p>
            <p className={cn('text-xs font-medium', calc.margin >= assumptions.targetMargin ? 'text-emerald-700' : 'text-amber-700')}>
              {(calc.margin >= assumptions.targetMargin ? 'Meets ' : 'Below ') + assumptions.targetMargin + '% target'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">Total monthly hours</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900" data-testid="estimator-hours">{hrs(calc.monthlyHours)}</p>
            <p className="text-xs text-slate-500">{hrs(assumptions.pmPct) + '% project management included'}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">One-time setup</p>
            <p className="text-lg font-semibold tabular-nums text-slate-900" data-testid="estimator-onetime">{money(calc.oneTimePrice)}</p>
            <p className="text-xs text-slate-500">{calc.oneTimeHours > 0 ? hrs(calc.oneTimeHours) + ' hrs incl. PM' : 'No one-time items'}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-4 px-4 py-6 lg:px-8">
        <header>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-orange">Sales</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Brandastic Marketing Service & Pricing Estimator</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Scope a marketing retainer, see its true cost and margin, and produce one bundled monthly proposal price. Marketing services only; landing pages are the one web item included.
          </p>
          <p className="mt-2 text-xs text-slate-500">{dataNote}</p>
        </header>

        <Card title="Start here">
          <div className="space-y-4">
            <Segmented
              options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
              value={preset}
              onChange={applyPreset}
            />
            <label className="block text-sm font-medium text-slate-700">
              Client name (for the proposal summary)
              <Input className="mt-1" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client name" />
            </label>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Agreement term</p>
              <Segmented
                options={[
                  { value: 'annual', label: 'Annual ' + money2(calc.annualRate) + '/hr' },
                  { value: 'mtm', label: 'Month-to-month ' + money2(calc.mtmRate) + '/hr' },
                ]}
                value={term}
                onChange={setTerm}
              />
              <p className="mt-2 text-sm text-slate-600">
                An annual agreement saves the client {money(calc.mtmPrice - calc.annualPrice)}/month compared with month-to-month.
              </p>
            </div>
          </div>
        </Card>

        <Accordion title="Financial assumptions">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-600">Monthly overhead ($)
              <Input className="mt-1" type="number" value={String(assumptions.monthlyOverhead)} onChange={(e) => setAssumption('monthlyOverhead', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Paying client hours base (hrs/mo)
              <Input className="mt-1" type="number" value={String(assumptions.hoursBase)} onChange={(e) => setAssumption('hoursBase', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Target net margin (%)
              <Input className="mt-1" type="number" value={String(assumptions.targetMargin)} onChange={(e) => setAssumption('targetMargin', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Multi-channel floor ($/mo)
              <Input className="mt-1" type="number" value={String(assumptions.floor)} onChange={(e) => setAssumption('floor', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Annual Rate ($/hr)
              <Input className="mt-1" type="number" value={String(assumptions.billingRate)} onChange={(e) => setAssumption('billingRate', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Month-to-Month Rate ($/hr)
              <Input className="mt-1" type="number" value={String(assumptions.mtmRate)} onChange={(e) => setAssumption('mtmRate', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Project management (% of delivery hrs)
              <Input className="mt-1" type="number" value={String(assumptions.pmPct)} onChange={(e) => setAssumption('pmPct', e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">Project manager
              <div className="mt-1">
                <AssigneeSelect team={team} value={pmRole} onChange={setPmRole} />
              </div>
            </label>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={assumptions.addClientToBase} onChange={(e) => setAssumptions((p) => ({ ...p, addClientToBase: e.target.checked }))} />
            Add this client's hours to the overhead base (new-client method)
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={assumptions.enforceFloor} onChange={(e) => setAssumptions((p) => ({ ...p, enforceFloor: e.target.checked }))} />
            Automatically apply the multi-channel floor
          </label>
          <p className="mt-3 text-sm text-slate-500">
            Overhead share = monthly overhead × client hours ÷ paying client hours base. Two reference values for the base: 738 hrs a month, the total of active client contracts in December, and 882 hrs a month, the total used on the Enclave cost breakdown. For a brand-new client, the switch above also adds that client's own hours to the base. Employer payroll taxes are included in monthly overhead.
          </p>
          <Button
            className="mt-3"
            variant="outline"
            onClick={() => {
              setAssumptions({ ...liveDefaults.assumptions })
              setPmRole(ASSUMPTIONS.pmRole)
              setTeam(liveDefaults.team.map((p) => ({ ...p })))
            }}
          >
            Reset assumptions
          </Button>
        </Accordion>

        <Card title="Internal scoping" caption="Switch a service on, set monthly hours, and pick who does the work. Each row shows its planning range (low / typical / high) and labor cost.">
          {categories.map((cat) => (
            <div key={cat} className="mb-4">
              <h3 className="text-sm font-semibold text-slate-900">{cat}</h3>
              {serviceList(SERVICES.filter((s) => s.category === cat))}
            </div>
          ))}
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Landing Pages</h3>
            {serviceList([LANDING_MONTHLY])}
          </div>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Photoshoots</h3>
            {serviceList([PHOTOSHOOTS])}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Project management</h3>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-[200px]">
                <p className="text-sm font-medium text-slate-900">Project management</p>
                <p className="text-xs text-slate-500">{assumptions.pmPct + '% of ' + hrs(calc.delivery) + ' delivery hrs · change the project manager in Financial assumptions'}</p>
              </div>
              <div className="w-[84px] shrink-0 text-right text-sm text-slate-900">{hrs(calc.pmHours) + ' hrs'}</div>
              <div className="w-[72px] shrink-0 text-right text-sm tabular-nums text-slate-900">{money(calc.pmHours * rateOf(team, pmRole))}</div>
              <div className="w-full text-sm text-slate-900 sm:ml-auto sm:w-[190px]">{shortName(team, pmRole) + ' · ' + money2(rateOf(team, pmRole))}</div>
            </div>
          </div>
        </Card>

        <Card title="One-Time Setup / Custom Items" caption="Add any one-time items, such as landing page builds, photo shoots, discovery, or CRM setup. They are priced separately from the monthly retainer and carry the same project management percentage. If quantity is left blank, it counts as 1.">
          <div className="divide-y divide-slate-100">
            {items.map((it) => {
              const h = itemHours(it)
              return (
                <div key={it.id} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <div className="min-w-0 flex-1 basis-[220px]">
                    <Input value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} placeholder="e.g., Landing page build, photo shoot, discovery, CRM setup" />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    Hours
                    <Input className="w-[72px]" type="number" value={it.hours} onChange={(e) => setItem(it.id, { hours: e.target.value })} />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    Qty
                    <Input className="w-[64px]" type="number" value={it.qty} onChange={(e) => setItem(it.id, { qty: e.target.value })} />
                  </label>
                  <div className="w-[72px] shrink-0 text-right text-sm tabular-nums text-slate-900">{h > 0 ? money(h * rateOf(team, it.role)) : '—'}</div>
                  <div className="w-full min-w-0 sm:ml-auto sm:w-[190px]">
                    <AssigneeSelect team={team} value={it.role} onChange={(role) => setItem(it.id, { role })} />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => removeItem(it.id)}>{items.length > 1 ? 'Remove' : 'Clear'}</Button>
                </div>
              )
            })}
          </div>
          <Button className="mt-3" variant="outline" onClick={addItem}>+ Add item</Button>
        </Card>

        <Accordion title="Live margin and internal economics">
          <dl className="space-y-2 text-sm">
            {[
              ['Delivery hours', hrs(calc.delivery) + ' hrs'],
              ['Project management hours', hrs(calc.pmHours) + ' hrs'],
              ['Total monthly hours', hrs(calc.monthlyHours) + ' hrs'],
              ['Direct labor cost', money(calc.monthlyLabor)],
              ['Allocated overhead', money(calc.overhead)],
              ['Total monthly cost', money(calc.totalCost)],
              ['Price at hours × ' + money2(calc.termRate) + '/hr', money(calc.hoursPrice)],
              ['Price for ' + assumptions.targetMargin + '% margin', money(calc.marginPrice)],
              ['Monthly price used', money(calc.price)],
              ['Effective rate', money2(calc.effective) + '/hr'],
              ['Net profit', money(calc.profit)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-slate-100 py-1.5">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-slate-700">
            Net margin <span className="font-semibold">{pct(calc.margin)}</span> {calc.margin >= assumptions.targetMargin ? 'meets' : 'is below'} the {assumptions.targetMargin}% target.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => setOverride(String(Math.round(calc.marginPrice)))}>Use price for {assumptions.targetMargin}% margin</Button>
            <Button variant="outline" onClick={() => setOverride('')}>Back to hours × rate</Button>
          </div>
          <label className="mt-3 block text-sm text-slate-600">
            Manual monthly price override ($)
            <Input className="mt-1" type="number" value={override} onChange={(e) => setOverride(e.target.value)} placeholder={String(Math.round(calc.suggested))} />
          </label>

          <h3 className="mt-5 text-sm font-semibold text-slate-900">Retainer floor and guardrails</h3>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-600">Core channels active</dt><dd>{calc.channels}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-600">Retainer type</dt><dd>{calc.multi ? 'Multi-channel (' + money(assumptions.floor) + ' floor)' : 'Single-channel (may sit below ' + money(assumptions.floor) + ')'}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-600">Floor check</dt><dd>{belowFloor ? 'Below floor' : calc.multi ? 'Meets floor' : 'Not applied'}</dd></div>
          </dl>
          {belowFloor ? (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              The monthly price is {money(calc.price)}, under the {money(assumptions.floor)} minimum for multi-channel retainers.
              <div className="mt-2">
                <Button size="sm" variant="outline" onClick={() => setOverride(String(assumptions.floor))}>Apply {money(assumptions.floor)} floor</Button>
              </div>
            </div>
          ) : null}
          {guardrails.length ? (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{guardrails.join(' ')}</div>
          ) : null}

          <h3 className="mt-5 text-sm font-semibold text-slate-900">Annual vs. month-to-month</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-slate-500">
                  <th className="py-2 pr-3 font-medium">Term</th>
                  <th className="py-2 pr-3 font-medium">Rate</th>
                  <th className="py-2 pr-3 font-medium">Monthly price</th>
                  <th className="py-2 font-medium">Margin</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2 pr-3">Annual agreement</td>
                  <td className="py-2 pr-3">{money2(calc.annualRate)}/hr</td>
                  <td className="py-2 pr-3">{money(calc.annualPrice)}</td>
                  <td className="py-2">{pct(calc.annualPrice > 0 ? ((calc.annualPrice - calc.totalCost) / calc.annualPrice) * 100 : 0)}</td>
                </tr>
                <tr>
                  <td className="py-2 pr-3">Month-to-month</td>
                  <td className="py-2 pr-3">{money2(calc.mtmRate)}/hr</td>
                  <td className="py-2 pr-3">{money(calc.mtmPrice)}</td>
                  <td className="py-2">{pct(calc.mtmPrice > 0 ? ((calc.mtmPrice - calc.totalCost) / calc.mtmPrice) * 100 : 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {calc.oneTimeHours > 0 ? (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-900">One-time setup / custom items (internal)</h3>
              <dl className="mt-2 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt>One-time hours incl. PM</dt><dd>{hrs(calc.oneTimeHours)} hrs</dd></div>
                <div className="flex justify-between gap-3"><dt>One-time labor cost</dt><dd>{money(calc.oneTimeLabor)}</dd></div>
                <div className="flex justify-between gap-3"><dt>One-time overhead share</dt><dd>{money(calc.oneTimeOverhead)}</dd></div>
                <div className="flex justify-between gap-3"><dt>One-time price at hours × rate</dt><dd>{money(calc.oneTimePrice)}</dd></div>
                <div className="flex justify-between gap-3"><dt>One-time price for {assumptions.targetMargin}% margin</dt><dd>{money(calc.oneTimeMarginPrice)}</dd></div>
              </dl>
            </div>
          ) : null}
        </Accordion>

        <Card title="Client-Ready Proposal Summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt>Monthly retainer (annual agreement)</dt><dd className="font-medium">{money(calc.annualPrice)}/mo</dd></div>
            <div className="flex justify-between gap-3"><dt>Monthly retainer (month-to-month)</dt><dd className="font-medium">{money(calc.mtmPrice)}/mo</dd></div>
            {calc.oneTimePrice > 0 ? <div className="flex justify-between gap-3"><dt>One-time setup / custom items</dt><dd className="font-medium">{money(calc.oneTimePrice)}</dd></div> : null}
          </dl>
          <pre className="mt-4 max-h-[420px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-800" data-testid="estimator-proposal">{proposalText}</pre>
          <Button className="mt-3" variant="outline" onClick={copyProposal}>
            <Copy className="mr-2 h-4 w-4" />
            {copied ? 'Copied' : 'Copy proposal'}
          </Button>
        </Card>

        <Accordion title="Team rates reference" caption="Live rates from brandastic.co/people when available. Edits apply to this session only.">
          <div className="divide-y divide-slate-100">
            {team.map((person) => (
              <div key={person.id} className="flex min-w-0 flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">{person.name}</p>
                  <p className="text-xs text-slate-500">{person.type === 'employee' ? 'Employee' : 'Contractor'} · {money2(person.rate)}/hr</p>
                </div>
                <Input
                  className="w-[110px]"
                  type="number"
                  value={String(person.rate)}
                  onChange={(e) => setTeam((prev) => prev.map((p) => (p.id === person.id ? { ...p, rate: num(e.target.value) } : p)))}
                />
              </div>
            ))}
          </div>
        </Accordion>
      </div>
    </div>
  )
}
