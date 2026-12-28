import { Input } from './ui/input'
import { cn } from '../lib/utils'
import { DEFAULT_CASH_SAFETY, DEFAULT_STARTING_CASH, STARTING_CASH_NOTE, cashForecast, money, withCommas } from '../lib/scenarioClients'
import { QBO_NET_LOC_STARTING_CASH, QBO_SNAPSHOT_LABEL, QBO_STARTING_CASH } from '../lib/qboSnapshot'

function flagLabel(row, lowestKey) {
  const labels = []
  if (row.key === lowestKey) labels.push('Lowest cash month')
  if (row.negative) labels.push('Negative cash')
  else if (row.belowSafety) labels.push('Below safety threshold')
  return labels
}

export default function ScenarioCashForecast({
  months,
  startingCash,
  cashSafety,
  onStartingCash,
  onCashSafety,
}) {
  const forecast = cashForecast(months, startingCash, cashSafety)
  const lowestKey = forecast.lowest?.key
  const cashValues = forecast.rows.map((row) => row.endingCash)
  const maxCash = Math.max(0, forecast.startingCash, ...cashValues)
  const minCash = Math.min(0, forecast.startingCash, ...cashValues)
  const cashSpan = maxCash - minCash || 1
  const startLabel = withCommas(startingCash)
  const safetyLabel = withCommas(cashSafety)

  return (
    <div className="mt-6 rounded-2xl border-2 border-[#1644ED] bg-white p-5 shadow-sm sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED]">Forecasted ending cash balance</p>
      <p className="mt-2 text-sm text-slate-600">
        Starting cash plus each month’s net cash flow. This updates as soon as a client scenario changes.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-slate-700">
            Starting Cash Balance
            <Input
              className="mt-1 h-12 text-lg tabular-nums"
              value={startLabel}
              onChange={(event) => onStartingCash(withCommas(event.target.value))}
              placeholder={DEFAULT_STARTING_CASH}
              inputMode="decimal"
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-full bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              onClick={() => onStartingCash(QBO_STARTING_CASH)}
            >
              QBO Bank Cash ($143,908)
            </button>
            <button
              type="button"
              className="h-10 rounded-full bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              onClick={() => onStartingCash(QBO_NET_LOC_STARTING_CASH)}
            >
              Net of LOC ($69,115)
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">{QBO_SNAPSHOT_LABEL}</p>
        </div>
        <label className="block text-sm font-semibold text-slate-700">
          Cash safety threshold
          <Input
            className="mt-1 h-12 text-lg tabular-nums"
            value={safetyLabel}
            onChange={(event) => onCashSafety(withCommas(event.target.value))}
            placeholder={DEFAULT_CASH_SAFETY}
            inputMode="decimal"
          />
        </label>
      </div>
      <p className="mt-2 text-sm text-slate-500">{STARTING_CASH_NOTE}</p>
      <p className="mt-1 text-sm text-slate-500">
        Months below {money(forecast.safetyThreshold)} are flagged. Negative months are flagged separately.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Starting cash</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{money(forecast.startingCash)}</p>
        </div>
        <div className="rounded-xl border bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cash after 12 months</p>
          <p className={cn('mt-1 text-2xl font-bold tabular-nums', forecast.endingCash < 0 ? 'text-red-600' : 'text-slate-900')}>
            {money(forecast.endingCash)}
          </p>
        </div>
        <div className={cn('rounded-xl border px-4 py-3', forecast.lowest?.negative ? 'border-red-200 bg-red-50' : forecast.lowestIsBelowSafety ? 'border-amber-200 bg-amber-50' : 'bg-slate-50')}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lowest cash month</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{money(forecast.lowest?.endingCash)}</p>
          <p className="mt-1 text-sm font-medium text-slate-700">{forecast.lowest?.label || '—'}</p>
        </div>
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold text-slate-900">Month-by-month cash balance</p>
        <p className="text-xs text-slate-500">Each bar is the forecasted ending cash balance for that month.</p>
        <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-12">
          {forecast.rows.map((row) => {
            const height = Math.max(8, Math.round(((row.endingCash - minCash) / cashSpan) * 120))
            const flags = flagLabel(row, lowestKey)
            const shortLabel = row.label.replace(' 20', ' ')
            return (
              <div key={row.key} className="flex min-w-0 flex-col items-center">
                <div className="flex h-32 w-full items-end justify-center">
                  <div
                    className={cn(
                      'w-full max-w-[2.25rem] rounded-t-md',
                      row.negative ? 'bg-red-500' : row.belowSafety ? 'bg-amber-500' : 'bg-[#1644ED]',
                      row.key === lowestKey && 'ring-2 ring-slate-900 ring-offset-1',
                    )}
                    style={{ height }}
                    title={`${row.label}: ${money(row.endingCash)}`}
                  />
                </div>
                <p className="mt-1 text-center text-[10px] font-medium text-slate-600">{shortLabel}</p>
                {flags.length ? (
                  <p className="mt-1 text-center text-[10px] font-semibold leading-tight text-slate-800">{flags.join(' · ')}</p>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-6 overflow-auto rounded-xl border">
        <table className="min-w-full text-sm">
          <caption className="border-b bg-slate-50 px-4 py-2 text-left text-sm font-semibold text-slate-900">
            Month-by-Month Cash Balance Forecast
          </caption>
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2">Month</th>
              <th className="px-4 py-2 text-right">Projected Revenue</th>
              <th className="px-4 py-2 text-right">Projected Expenses</th>
              <th className="px-4 py-2 text-right">Net Monthly Cash Flow</th>
              <th className="px-4 py-2 text-right">Forecasted Ending Cash Balance</th>
              <th className="px-4 py-2">Cash flag</th>
            </tr>
          </thead>
          <tbody>
            {forecast.rows.map((row) => {
              const flags = flagLabel(row, lowestKey)
              return (
                <tr
                  key={row.key}
                  className={cn(
                    'border-t',
                    row.negative ? 'bg-red-50' : row.belowSafety ? 'bg-amber-50' : '',
                    row.key === lowestKey && 'font-medium',
                  )}
                >
                  <td className="px-4 py-2">{row.label}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{money(row.projectedRevenue)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{money(row.projectedExpenses)}</td>
                  <td className={cn('px-4 py-2 text-right tabular-nums', row.netCashFlow < 0 ? 'text-red-600' : 'text-emerald-700')}>
                    {money(row.netCashFlow)}
                  </td>
                  <td className={cn('px-4 py-2 text-right tabular-nums font-semibold', row.endingCash < 0 ? 'text-red-600' : 'text-slate-900')}>
                    {money(row.endingCash)}
                  </td>
                  <td className="px-4 py-2 text-xs font-semibold text-slate-700">{flags.join(' · ') || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
