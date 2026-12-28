import { money } from '../lib/scenarioClients'
import { buildBreakEvenSnapshot } from '../lib/scenarioBreakEven'

function signedMoney(value) {
  const amount = Math.round(Number(value) || 0)
  const formatted = money(Math.abs(amount))
  if (amount > 0) return `+${formatted}`
  if (amount < 0) return `-${formatted}`
  return formatted
}

export default function ScenarioBreakEven({ revenue, costs, rent, parents }) {
  const snapshot = buildBreakEvenSnapshot({ revenue, costs, rent, parents })
  const short = snapshot.shortfall > 0
  const ahead = snapshot.shortfall < 0

  return (
    <section className="rounded-2xl border-2 border-[#1644ED] bg-white p-5 shadow-sm dark:border-sky-500 dark:bg-slate-900 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">Break-even</p>
      <p className="mt-2 text-2xl font-bold leading-snug tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
        {`Break-even: ${money(snapshot.breakEven)}/mo. Billing: ${money(snapshot.revenue)}/mo. `}
        <span className={short ? 'text-red-600 dark:text-red-400' : ahead ? 'text-emerald-700 dark:text-emerald-400' : ''}>
          {`${short ? 'Short' : ahead ? 'Ahead' : 'Even'}: ${money(Math.abs(snapshot.shortfall))}/mo.`}
        </span>
      </p>

      <h2 className="mt-6 text-xl font-bold text-slate-900 dark:text-slate-50">Monthly snapshot</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <th className="py-2 pr-4">Scenario</th>
              <th className="py-2 text-right">Per month</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.rows.map((row) => {
              const gap = row.amount < 0
              const profit = row.amount > 0
              return (
                <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-3 pr-4 text-sm font-medium text-slate-800 dark:text-slate-100">{row.label}</td>
                  <td
                    className={`py-3 text-right text-xl font-bold tabular-nums ${
                      gap ? 'text-red-600 dark:text-red-400' : profit ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-50'
                    }`}
                  >
                    {signedMoney(row.amount)}
                    <span className="ml-2 text-sm font-semibold text-slate-500">per month</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">
        {`Feb 4% raises cost -${money(snapshot.raiseCost)} per month, subtracted from any line.`}
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Billing is December 2026 QuickBooks invoices excluding late fees. Enclave is already in that billing. The parents’ payment is Justin’s personal obligation, shown for planning and not a company expense. Intuit Financing is paid off and is not in the break-even cost.
      </p>
    </section>
  )
}
