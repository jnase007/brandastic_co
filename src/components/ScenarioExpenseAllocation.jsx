import { Link } from 'react-router-dom'
import { money } from '../lib/scenarioClients'
import { expenseAllocationSummary } from '../lib/qboExpenseAllocation'

function pctLabel(value) {
  if (value == null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(1)}%`
}

export default function ScenarioExpenseAllocation() {
  const summary = expenseAllocationSummary()
  const maxAmount = Math.max(...summary.rows.map((row) => row.amount), 1)

  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">
        Per month, 90-day avg
      </p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
        Where the money goes
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {summary.label}. {summary.note}
      </p>
      <p className="mt-2 text-sm">
        <Link className="font-semibold text-[#1644ED] dark:text-sky-400" to="/scenarios/allocation">
          Open Allocation to see what eats each bucket
        </Link>
      </p>

      <div className="mt-6 space-y-4">
        {summary.rows.map((row) => {
          const width = Math.max(4, Math.round((row.amount / maxAmount) * 100))
          return (
            <div key={row.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-base font-semibold text-slate-900 dark:text-slate-50">{row.name}</p>
                <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {money(row.amount)}/mo
                  <span className="ml-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                    {pctLabel(row.pct)} of total
                  </span>
                </p>
              </div>
              {row.detail ? (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{row.detail}</p>
              ) : null}
              <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#1644ED] dark:bg-sky-400"
                  style={{ width: `${width}%` }}
                  title={`${row.name}: ${money(row.amount)} per month, ${pctLabel(row.pct)} of total`}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
        <p className="text-lg font-semibold text-slate-900 dark:text-slate-50">Total monthly expenses</p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
          {money(summary.total)}
          <span className="ml-2 text-base font-semibold text-slate-500 dark:text-slate-400">/mo · 90-day avg</span>
        </p>
      </div>
    </section>
  )
}
