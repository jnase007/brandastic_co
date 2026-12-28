import { money } from '../lib/scenarioClients'
import { buildBreakEvenSnapshot } from '../lib/scenarioBreakEven'

function signedMoney(value) {
  const amount = Math.round(Number(value) || 0)
  const formatted = money(Math.abs(amount))
  if (amount > 0) return `+${formatted}`
  if (amount < 0) return `-${formatted}`
  return formatted
}

export default function ScenarioBreakEven({ revenue, costs, rent }) {
  const snapshot = buildBreakEvenSnapshot({ revenue, costs, rent })

  return (
    <section className="rounded-2xl border-2 border-[#1644ED] bg-white p-5 shadow-sm dark:border-sky-500 dark:bg-slate-900 sm:p-6">
      <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
        {`Break-even ${money(snapshot.breakEven)}/mo · Billing ${money(snapshot.revenue)}/mo`}
      </p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-red-600 dark:text-red-400 sm:text-4xl">
        {`Today: ${signedMoney(snapshot.todayEverythingPaid)} per month`}
      </p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 sm:text-4xl">
        {`Office leased out (${money(snapshot.tenantRent)} tenant): ${signedMoney(snapshot.officeLeasedOut)} per month`}
      </p>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
        {`Includes SBA loan, rent, and all salaries. Parents' ${money(snapshot.parents)} is paid from Justin's pay, not a company cost.`}
      </p>
    </section>
  )
}
