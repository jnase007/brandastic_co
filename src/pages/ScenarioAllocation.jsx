import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { money } from '../lib/scenarioClients'
import { useLaborRateRows } from '../lib/laborRates'
import { fetchBilling } from '../lib/billingApi'
import { allocationBreakdown } from '../lib/qboExpenseBreakdown'
import { QBO_EXPENSE_ALLOCATION_LABEL } from '../lib/qboExpenseAllocation'

function pctLabel(value) {
  if (value == null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(1)}%`
}

function Amount({ value, credit = false }) {
  return (
    <p className={`text-2xl font-bold tabular-nums ${credit || value < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-50'}`}>
      {money(value)}
      <span className="ml-2 text-sm font-semibold text-slate-500 dark:text-slate-400">/mo · 90-day avg</span>
    </p>
  )
}

export default function ScenarioAllocation() {
  const { rows, ready, error } = useLaborRateRows()
  const [subscriptions, setSubscriptions] = useState([])
  const [billingNote, setBillingNote] = useState('')

  useEffect(() => {
    let cancel = false
    fetchBilling()
      .then((result) => {
        if (cancel) return
        const list = result?.report?.subscriptions?.items || []
        setSubscriptions(Array.isArray(list) ? list : [])
        if (!Array.isArray(list) || !list.length) {
          setBillingNote('Software vendor lines from the billing subscriptions feed are not available in this session.')
        }
      })
      .catch(() => {
        if (!cancel) setBillingNote('Software vendor lines from the billing subscriptions feed are not available in this session.')
      })
    return () => { cancel = true }
  }, [])

  const breakdown = useMemo(
    () => allocationBreakdown({ laborRows: rows || [], subscriptions }),
    [rows, subscriptions],
  )

  if (!ready) return <div className="p-8 text-sm text-slate-500">Loading…</div>

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <PageHeader
        title="Allocation"
        description="What eats each monthly expense bucket. Every figure is per month, 90-day avg."
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Link className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100" to="/scenarios">Overview</Link>
        <Link className="rounded-full bg-[#1644ED] px-4 py-2 text-sm font-semibold text-white" to="/scenarios/allocation">Allocation</Link>
      </div>
      <p className="mt-2 text-sm text-slate-500">
        <Link className="font-medium text-[#1644ED]" to="/people">People</Link>
      </p>
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

      <section className="mt-6 rounded-3xl border-2 border-[#1644ED] bg-slate-50 p-5 dark:border-sky-500 dark:bg-slate-950 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">Per month, 90-day avg</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">Where the money goes</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{QBO_EXPENSE_ALLOCATION_LABEL}</p>
        <p className="mt-4 text-5xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
          {money(breakdown.summary.total)}
          <span className="ml-2 text-lg font-semibold text-slate-500">/mo total</span>
        </p>
      </section>

      <div className="mt-8 space-y-8">
        {breakdown.categories.map((block) => (
          <section key={block.category.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {pctLabel(block.category.pct)} of total monthly expenses
                </p>
                <h3 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">{block.category.name}</h3>
              </div>
              <Amount value={block.category.amount} />
            </div>
            {block.category.detail ? <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{block.category.detail}</p> : null}
            {block.note ? <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{block.note}</p> : null}
            {block.category.id === 'software' && billingNote ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{billingNote}</p>
            ) : null}

            {block.category.id === 'contractors' ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  QuickBooks contractor payees · gross {money(block.extra.gross)}/mo · net {money(block.extra.net)}/mo after the Higlobe credit
                </p>
                {block.items.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 px-4 py-4 dark:border-slate-700">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-lg font-semibold text-slate-900 dark:text-slate-50">{item.name}</p>
                      <Amount value={item.amount} credit={item.credit} />
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.detail}</p>
                  </div>
                ))}
                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Named contractors on the labor-rates roster
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Planned monthly cost uses hourly rate × weekly hours × 52/12. This is roster math, not the QuickBooks payee total.
                  </p>
                  <div className="mt-3 space-y-3">
                    {block.extra.gustoPeople.map((person) => (
                      <div key={person.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800">
                        <div>
                          <p className="text-base font-semibold text-slate-900 dark:text-slate-50">{person.name}</p>
                          <p className="text-sm text-slate-600 dark:text-slate-300">
                            {person.role} · ${person.hourly}/hr · {person.weeklyCapacity || 40} hrs/wk
                          </p>
                        </div>
                        <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                          {money(person.plannedMonthly)}
                          <span className="ml-2 text-sm font-semibold text-slate-500">planned /mo</span>
                        </p>
                      </div>
                    ))}
                    {!block.extra.gustoPeople.length ? (
                      <p className="text-sm text-slate-500">No named contractors loaded from labor rates.</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {block.items.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-slate-200 px-4 py-4 dark:border-slate-700">
                    <div>
                      <p className="text-lg font-semibold text-slate-900 dark:text-slate-50">{item.name}</p>
                      {item.detail ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.detail}</p> : null}
                    </div>
                    <Amount value={item.amount} />
                  </div>
                ))}
                {!block.items.length ? (
                  <p className="text-sm text-slate-500">No itemized lines are available for this bucket yet.</p>
                ) : null}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}
