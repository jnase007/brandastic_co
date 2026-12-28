import { money, parseMoney, withCommas } from '../lib/scenarioClients'
import { buildBreakEvenSnapshot, DEFAULT_PARENTS_MONTHLY } from '../lib/scenarioBreakEven'

function signedMoney(value) {
  const amount = Math.round(Number(value) || 0)
  const formatted = money(Math.abs(amount))
  if (amount > 0) return `+${formatted}`
  if (amount < 0) return `-${formatted}`
  return formatted
}

function toneClass(value) {
  if (value < 0) return 'text-red-600 dark:text-red-400'
  if (value > 0) return 'text-emerald-700 dark:text-emerald-400'
  return 'text-slate-900 dark:text-slate-50'
}

export default function ScenarioBreakEven({
  revenue,
  costs,
  rent,
  parents = DEFAULT_PARENTS_MONTHLY,
  parentsInput,
  onParentsInput,
}) {
  const parentsMonthly = parentsInput == null ? parents : parseMoney(parentsInput)
  const snapshot = buildBreakEvenSnapshot({ revenue, costs, rent, parents: parentsMonthly })

  return (
    <section className="rounded-2xl border-2 border-[#1644ED] bg-white p-5 shadow-sm dark:border-sky-500 dark:bg-slate-900 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">Break-even</p>
      <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
        {`Break-even ${money(snapshot.breakEven)}/mo. Billing ${money(snapshot.revenue)}/mo.`}
      </p>
      <p className={`mt-4 text-2xl font-bold leading-snug tracking-tight sm:text-3xl ${toneClass(snapshot.scenarioEverythingPaid)}`}>
        {`Scenario 1, everything paid (SBA loan, rent to OC Tech Studio, all salaries incl. Justin's): ${signedMoney(snapshot.scenarioEverythingPaid)} per month`}
      </p>
      <p className={`mt-3 text-2xl font-bold leading-snug tracking-tight sm:text-3xl ${toneClass(snapshot.scenarioPlusParents)}`}>
        {`Scenario 2, plus parents' ${money(snapshot.parents)}: ${signedMoney(snapshot.scenarioPlusParents)} per month`}
      </p>

      <label className="mt-4 block max-w-xs text-sm font-semibold text-slate-700 dark:text-slate-200">
        Parents’ payment / mo
        <input
          className="mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-lg tabular-nums dark:border-slate-600 dark:bg-slate-950"
          inputMode="decimal"
          value={parentsInput ?? withCommas(String(parentsMonthly || DEFAULT_PARENTS_MONTHLY))}
          onChange={(event) => onParentsInput?.(withCommas(event.target.value))}
        />
      </label>

      <h2 className="mt-6 text-xl font-bold text-slate-900 dark:text-slate-50">Monthly snapshot</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <th className="py-2 pr-4">Scenario</th>
              <th className="py-2 text-right">Per month</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.rows.map((row) => (
              <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="py-3 pr-3 text-sm font-medium text-slate-800 dark:text-slate-100">{row.label}</td>
                <td className={`whitespace-nowrap py-3 text-right text-lg font-bold tabular-nums sm:text-xl ${toneClass(row.amount)}`}>
                  {signedMoney(row.amount)}
                  <span className="ml-2 text-sm font-semibold text-slate-500">per month</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">
        {`Feb 4% raises cost -${money(snapshot.raiseCost)} per month, subtracted from any line.`}
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Intuit loan paid off, final payment Dec 2026. The snapshot is forward-looking from Jan 2027. Billing is December 2026 QuickBooks invoices excluding late fees. Enclave is already in that billing. The parents’ payment is Justin’s personal obligation, shown for planning and not a company expense.
      </p>
    </section>
  )
}
