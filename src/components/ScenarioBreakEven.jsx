import { money, parseMoney, withCommas } from '../lib/scenarioClients'
import { buildBreakEvenSnapshot, DEFAULT_PARENTS_MONTHLY, DEFAULT_TENANT_RENT_MONTHLY } from '../lib/scenarioBreakEven'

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
  tenantRent = DEFAULT_TENANT_RENT_MONTHLY,
  tenantRentInput,
  onTenantRentInput,
}) {
  const parentsMonthly = parentsInput == null ? parents : parseMoney(parentsInput)
  const tenantRentMonthly = tenantRentInput == null ? tenantRent : parseMoney(tenantRentInput)
  const snapshot = buildBreakEvenSnapshot({
    revenue,
    costs,
    rent,
    parents: parentsMonthly,
    tenantRent: tenantRentMonthly,
  })

  return (
    <section className="rounded-2xl border-2 border-[#1644ED] bg-white p-5 shadow-sm dark:border-sky-500 dark:bg-slate-900 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">Break-even</p>
      <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">
        {`Break-even ${money(snapshot.breakEven)}/mo. Billing ${money(snapshot.revenue)}/mo.`}
      </p>
      <p className={`mt-4 text-2xl font-bold leading-snug tracking-tight sm:text-3xl ${toneClass(snapshot.todayEverythingPaid)}`}>
        {`Today, everything paid (SBA loan, rent to OC Tech Studio, all salaries; parents covered from Justin's pay/rent): ${signedMoney(snapshot.todayEverythingPaid)} per month`}
      </p>
      <p className={`mt-4 text-2xl font-bold leading-snug tracking-tight sm:text-3xl ${toneClass(snapshot.officeLeasedOut)}`}>
        {`Office leased out (overall, you + building): ${signedMoney(snapshot.todayEverythingPaid)} + tenant rent = ${signedMoney(snapshot.officeLeasedOut)} per month`}
      </p>
      <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
        {`Brandastic alone: ${signedMoney(snapshot.leasedWithoutRent)} (no rent), but your building stops receiving ${money(snapshot.rent)}, so overall you gain only the tenant's rent. The Suite 235 mortgage is paid from building rent either way.`}
      </p>

      <div className="mt-4 flex flex-wrap gap-4">
        <label className="block max-w-xs text-sm font-semibold text-slate-700 dark:text-slate-200">
          Tenant rent / mo
          <input
            className="mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-lg tabular-nums dark:border-slate-600 dark:bg-slate-950"
            inputMode="decimal"
            value={tenantRentInput ?? withCommas(String(tenantRentMonthly || DEFAULT_TENANT_RENT_MONTHLY))}
            onChange={(event) => onTenantRentInput?.(withCommas(event.target.value))}
          />
        </label>
        <label className="block max-w-xs text-sm font-semibold text-slate-700 dark:text-slate-200">
          Parents’ payment / mo
          <input
            className="mt-1 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-lg tabular-nums dark:border-slate-600 dark:bg-slate-950"
            inputMode="decimal"
            value={parentsInput ?? withCommas(String(parentsMonthly || DEFAULT_PARENTS_MONTHLY))}
            onChange={(event) => onParentsInput?.(withCommas(event.target.value))}
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {`Parents’ ${money(snapshot.parents)} is informational only. It is covered from Justin’s pay in both scenarios and is not deducted from either headline.`}
      </p>

      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">
        {`Feb 4% raises cost -${money(snapshot.raiseCost)} per month, subtracted from any line.`}
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Intuit loan paid off, final payment Dec 2026. The snapshot is forward-looking from Jan 2027. Billing is December 2026 QuickBooks invoices excluding late fees. Enclave is already in that billing. The parents’ payment is Justin’s personal obligation, shown for planning and not a company expense.
      </p>
    </section>
  )
}
