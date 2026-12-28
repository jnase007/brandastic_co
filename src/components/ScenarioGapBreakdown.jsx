import { money } from '../lib/scenarioClients'

export default function ScenarioGapBreakdown({ lines = [] }) {
  if (!lines.length) return null
  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">What’s in this gap</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Revenue minus each QuickBooks cost bucket, minus the SBA payment, equals the monthly gap. Parents’ loan and personal household costs are not included.
      </p>
      <div className="mt-4 space-y-2">
        {lines.map((line) => {
          const isGap = line.kind === 'gap'
          const isIn = line.kind === 'in' || line.kind === 'in-adjust'
          const signed = isIn || isGap ? line.amount : -Math.abs(line.amount)
          return (
            <div
              key={line.id}
              className={`flex flex-wrap items-baseline justify-between gap-2 rounded-xl px-3 py-2 ${isGap ? 'bg-slate-50 dark:bg-slate-800' : ''}`}
            >
              <div>
                <p className={`text-sm font-semibold ${isGap ? 'text-slate-900 dark:text-slate-50' : 'text-slate-700 dark:text-slate-200'}`}>
                  {line.kind === 'in-adjust' ? `Plus ${line.label}` : isIn ? line.label : isGap ? line.label : `Minus ${line.label}`}
                </p>
                {line.detail ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{line.detail}</p> : null}
              </div>
              <p className={`text-lg font-bold tabular-nums ${signed < 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-50'}`}>
                {money(signed)}
                <span className="ml-1 text-xs font-semibold text-slate-500">/mo</span>
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
