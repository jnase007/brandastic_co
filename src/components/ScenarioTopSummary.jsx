import { cn } from '../lib/utils'
import { money, parseMoney } from '../lib/scenarioClients'

function SummaryCard({ label, value, detail, tone = 'neutral' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p
        className={cn(
          'mt-2 text-4xl font-bold tabular-nums sm:text-5xl',
          tone === 'negative' && 'text-red-600 dark:text-red-400',
          tone === 'positive' && 'text-emerald-700 dark:text-emerald-400',
          tone === 'neutral' && 'text-slate-900 dark:text-slate-50',
        )}
      >
        {value}
      </p>
      {detail ? <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">{detail}</p> : null}
    </div>
  )
}

export default function ScenarioTopSummary({
  monthlyRevenue,
  monthlyCosts,
  monthlyGap,
  cashCushion,
}) {
  const gap = Number(monthlyGap) || 0
  const cushion = parseMoney(cashCushion)

  return (
    <section className="mt-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">This scenario</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">Monthly snapshot</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Monthly revenue"
          value={money(monthlyRevenue)}
          detail="Average money in over the next 12 months"
        />
        <SummaryCard
          label="Monthly costs"
          value={money(monthlyCosts)}
          detail="Average money out over the next 12 months"
        />
        <SummaryCard
          label="Monthly gap"
          value={money(gap)}
          detail={gap < 0 ? 'Average monthly cash gap' : 'Average monthly cash surplus'}
          tone={gap < 0 ? 'negative' : 'positive'}
        />
        <SummaryCard
          label="Cash cushion"
          value={money(cushion)}
          detail="Starting cash used for the 12-month forecast"
        />
      </div>
    </section>
  )
}
