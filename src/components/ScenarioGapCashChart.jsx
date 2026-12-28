import { useMemo, useState } from 'react'
import { cn } from '../lib/utils'
import {
  compactMoney,
  gapCashSummary,
  money,
  shortMonthLabel,
} from '../lib/scenarioClients'
import { QBO_NET_LOC_STARTING_CASH, QBO_STARTING_CASH } from '../lib/qboSnapshot'
import { COST_SOURCE_FOOTNOTE } from '../lib/companyCosts'

function niceTicks(min, max, count = 4) {
  const span = max - min || 1
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(Math.abs(raw) || 1))
  const step = Math.max(mag, Math.ceil(raw / mag) * mag)
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  const ticks = []
  for (let value = start; value <= end + step / 2; value += step) ticks.push(value)
  if (!ticks.includes(0) && min < 0 && max > 0) ticks.push(0)
  return ticks.sort((a, b) => a - b)
}

function farFrom(y, marks, gap = 14) {
  return marks.every((mark) => Math.abs(y - mark) >= gap)
}

function axisMoney(value) {
  if (value === 0) return '$0'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1000) {
    const thousands = abs / 1000
    const text = thousands >= 100 ? thousands.toFixed(0) : thousands.toFixed(thousands >= 10 ? 0 : 1).replace(/\.0$/, '')
    return `${sign}$${text}K`
  }
  return `${sign}$${Math.round(abs)}`
}

function KpiCard({ label, value, detail, tone = 'neutral' }) {
  return (
    <div
      className={cn(
        'rounded-2xl border bg-white px-4 py-4 shadow-sm dark:bg-slate-900',
        tone === 'negative' && 'border-red-200 dark:border-red-900',
        tone === 'positive' && 'border-emerald-200 dark:border-emerald-900',
        tone === 'neutral' && 'border-slate-200 dark:border-slate-700',
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p
        className={cn(
          'mt-2 text-3xl font-bold tabular-nums sm:text-4xl',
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

function GapBarChart({ rows }) {
  const [hover, setHover] = useState(null)
  const width = 720
  const height = 340
  const pad = { l: 62, r: 18, t: 32, b: 46 }
  const innerW = width - pad.l - pad.r
  const innerH = height - pad.t - pad.b
  const values = rows.map((row) => row.netCashFlow)
  const rawMax = Math.max(0, ...values)
  const rawMin = Math.min(0, ...values)
  const padY = Math.max(2500, (rawMax - rawMin) * 0.22)
  const maxY = rawMax + padY
  const minY = rawMin - padY
  const span = maxY - minY || 1
  const y = (value) => pad.t + innerH - ((value - minY) / span) * innerH
  const zero = y(0)
  const slot = innerW / Math.max(rows.length, 1)
  const barW = Math.min(36, slot * 0.62)
  const ticks = niceTicks(minY, maxY, 4).filter((tick) => tick === 0 || farFrom(y(tick), [zero], 16))
  const active = hover != null ? rows[hover] : null

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">Monthly Cash Gap / Surplus</h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Each bar is that month’s net cash flow. Green is surplus above $0. Red is a gap below $0.
      </p>
      <div className="mt-4 overflow-x-auto">
        <div className="relative max-xl:min-w-[640px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-80 w-full"
          role="img"
          aria-label="12-month bar chart of monthly cash gap or surplus"
        >
          <text x={14} y={height / 2} textAnchor="middle" transform={`rotate(-90 14 ${height / 2})`} className="fill-slate-500 text-[11px] dark:fill-slate-400">
            Monthly gap / surplus ($)
          </text>
          {ticks.map((tick) => (
            <g key={tick}>
              {tick === 0 ? null : (
                <line
                  x1={pad.l}
                  x2={width - pad.r}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-slate-200 dark:stroke-slate-700"
                />
              )}
              <text x={pad.l - 8} y={y(tick) + 4} textAnchor="end" className="fill-slate-500 text-[11px] dark:fill-slate-400">
                {axisMoney(tick)}
              </text>
            </g>
          ))}
          <line
            x1={pad.l}
            x2={width - pad.r}
            y1={zero}
            y2={zero}
            className="stroke-slate-900 dark:stroke-slate-100"
            strokeWidth="2"
          />
          <text x={width - pad.r} y={zero - 8} textAnchor="end" className="fill-slate-700 text-[11px] font-semibold dark:fill-slate-200">
            $0 break-even
          </text>
          {rows.map((row, i) => {
            const cx = pad.l + slot * i + slot / 2
            const top = y(Math.max(row.netCashFlow, 0))
            const bottom = y(Math.min(row.netCashFlow, 0))
            const barH = Math.max(2, bottom - top)
            const positive = row.netCashFlow >= 0
            const labelY = positive ? Math.min(top - 10, zero - 14) : Math.max(bottom + 16, zero + 18)
            return (
              <g key={row.key}>
                <rect
                  x={cx - barW / 2}
                  y={top}
                  width={barW}
                  height={barH}
                  rx="4"
                  className={positive ? 'fill-emerald-600' : 'fill-red-600'}
                />
                <text
                  x={cx}
                  y={labelY}
                  textAnchor="middle"
                  className={cn(
                    'text-[9px] font-semibold tabular-nums',
                    positive ? 'fill-emerald-800 dark:fill-emerald-300' : 'fill-red-700 dark:fill-red-300',
                  )}
                >
                  {compactMoney(row.netCashFlow)}
                </text>
                <text x={cx} y={height - 18} textAnchor="middle" className="fill-slate-600 text-[11px] dark:fill-slate-300">
                  {shortMonthLabel(row.key) || row.label}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="absolute inset-0 flex" style={{ paddingLeft: `${(pad.l / width) * 100}%`, paddingRight: `${(pad.r / width) * 100}%` }}>
          {rows.map((row, i) => (
            <button
              key={row.key}
              type="button"
              className="h-full flex-1 cursor-crosshair bg-transparent"
              aria-label={`${shortMonthLabel(row.key)} monthly cash ${row.netCashFlow >= 0 ? 'surplus' : 'gap'} ${money(row.netCashFlow)}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            />
          ))}
        </div>
        {active ? (
          <div className="pointer-events-none absolute left-1/2 top-3 z-10 w-56 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg dark:border-slate-600 dark:bg-slate-800">
            <p className="font-semibold text-slate-900 dark:text-slate-50">{shortMonthLabel(active.key) || active.label}</p>
            <p className={cn('mt-1 font-semibold tabular-nums', active.netCashFlow < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400')}>
              {active.netCashFlow < 0 ? 'Gap' : 'Surplus'} {money(active.netCashFlow)}
            </p>
            <p className="tabular-nums text-slate-600 dark:text-slate-300">Ending cash {money(active.endingCash)}</p>
          </div>
        ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-5 rounded-sm bg-emerald-600" aria-hidden="true" />
          Surplus month (bar above $0)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-5 rounded-sm bg-red-600" aria-hidden="true" />
          Gap month (bar below $0)
        </span>
        <span>$0 break-even line</span>
      </div>
    </div>
  )
}

function CashCushionChart({ forecast }) {
  const [hover, setHover] = useState(null)
  const points = useMemo(() => {
    const start = {
      key: 'start',
      label: 'Start',
      endingCash: forecast.startingCash,
    }
    return [start, ...forecast.rows.map((row) => ({
      key: row.key,
      label: shortMonthLabel(row.key) || row.label,
      endingCash: row.endingCash,
    }))]
  }, [forecast])

  const width = 720
  const height = 340
  const pad = { l: 68, r: 22, t: 36, b: 46 }
  const innerW = width - pad.l - pad.r
  const innerH = height - pad.t - pad.b
  const cashValues = points.map((point) => point.endingCash)
  const rawMax = Math.max(forecast.safetyThreshold, forecast.startingCash, ...cashValues, 0)
  const rawMin = Math.min(0, forecast.safetyThreshold, ...cashValues)
  const padY = Math.max(8000, (rawMax - rawMin) * 0.18)
  const maxY = rawMax + padY
  const minY = Math.min(rawMin - padY, -Math.max(8000, Math.abs(rawMin) * 0.2))
  const span = maxY - minY || 1
  const x = (i) => pad.l + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW)
  const y = (value) => pad.t + innerH - ((value - minY) / span) * innerH
  const zero = y(0)
  const safetyY = y(forecast.safetyThreshold)
  const ticks = niceTicks(minY, maxY, 4).filter((tick) => farFrom(y(tick), [zero, safetyY], 14) || tick === 0)
  const line = points.map((point, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(point.endingCash)}`).join(' ')
  const area = `${line} L ${x(points.length - 1)} ${y(Math.max(minY, 0))} L ${x(0)} ${y(Math.max(minY, 0))} Z`
  const lowestIndex = points.reduce((best, point, i) => (point.endingCash < points[best].endingCash ? i : best), 0)
  const labeled = new Set([0, lowestIndex, points.length - 1])
  const lowestLabelBelow = lowestIndex > 0 && lowestIndex < points.length - 1 && (lowestIndex === points.length - 2 || lowestIndex === 1)
  const active = hover != null ? points[hover] : null

  const negativeBands = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (a.endingCash >= 0 && b.endingCash >= 0) continue
    negativeBands.push({
      x1: x(i),
      x2: x(i + 1),
    })
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-5">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">Forecasted Ending Cash Cushion</h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Ending cash starts at {money(forecast.startingCash)} and rolls forward with each month’s gap or surplus.
      </p>
      <div className="mt-4 overflow-x-auto">
        <div className="relative max-xl:min-w-[640px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-80 w-full"
          role="img"
          aria-label="12-month line chart of forecasted ending cash cushion"
        >
          <text x={16} y={height / 2} textAnchor="middle" transform={`rotate(-90 16 ${height / 2})`} className="fill-slate-500 text-[11px] dark:fill-slate-400">
            Ending cash ($)
          </text>
          {ticks.map((tick) => (
            <g key={tick}>
              {tick === 0 ? null : (
                <line
                  x1={pad.l}
                  x2={width - pad.r}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-slate-200 dark:stroke-slate-700"
                />
              )}
              {farFrom(y(tick), [safetyY], 12) || tick === 0 ? (
                <text x={pad.l - 8} y={y(tick) + 4} textAnchor="end" className="fill-slate-500 text-[11px] dark:fill-slate-400">
                  {axisMoney(tick)}
                </text>
              ) : null}
            </g>
          ))}
          {negativeBands.map((band, i) => (
            <rect
              key={`neg-${i}`}
              x={band.x1}
              y={zero}
              width={Math.max(1, band.x2 - band.x1)}
              height={Math.max(0, pad.t + innerH - zero)}
              className="fill-red-500/15"
            />
          ))}
          <line
            x1={pad.l}
            x2={width - pad.r}
            y1={safetyY}
            y2={safetyY}
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeDasharray="6 5"
            strokeWidth="2"
          />
          <text
            x={pad.l + 6}
            y={Math.abs(safetyY - zero) < 18 ? safetyY - 8 : safetyY - 6}
            className="fill-amber-800 text-[11px] font-semibold dark:fill-amber-300"
          >
            Cash safety threshold {money(forecast.safetyThreshold)}
          </text>
          <line
            x1={pad.l}
            x2={width - pad.r}
            y1={zero}
            y2={zero}
            className="stroke-slate-900 dark:stroke-slate-100"
            strokeWidth="2"
          />
          <text
            x={width - pad.r}
            y={Math.abs(safetyY - zero) < 18 ? zero + 14 : zero - 6}
            textAnchor="end"
            className="fill-slate-700 text-[11px] font-semibold dark:fill-slate-200"
          >
            $0 cash
          </text>
          <path d={area} className="fill-sky-500/15 dark:fill-sky-400/20" />
          <path d={line} fill="none" className="stroke-sky-700 dark:stroke-sky-300" strokeWidth="3" />
          {points.map((point, i) => (
            <g key={point.key}>
              <circle
                cx={x(i)}
                cy={y(point.endingCash)}
                r={labeled.has(i) ? 5.5 : 4}
                className={point.endingCash < 0 ? 'fill-red-600' : 'fill-sky-700 dark:fill-sky-300'}
              />
              {labeled.has(i) ? (
                <text
                  x={x(i)}
                  y={i === lowestIndex && lowestLabelBelow ? y(point.endingCash) + 16 : Math.max(pad.t + 10, y(point.endingCash) - 10)}
                  textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
                  className="fill-slate-800 text-[10px] font-semibold tabular-nums dark:fill-slate-100"
                >
                  {money(point.endingCash)}
                </text>
              ) : null}
              <text x={x(i)} y={height - 18} textAnchor="middle" className="fill-slate-600 text-[10px] dark:fill-slate-300">
                {point.label}
              </text>
            </g>
          ))}
        </svg>
        <div className="absolute inset-0 flex" style={{ paddingLeft: `${(pad.l / width) * 100}%`, paddingRight: `${(pad.r / width) * 100}%` }}>
          {points.map((point, i) => (
            <button
              key={point.key}
              type="button"
              className="h-full flex-1 cursor-crosshair bg-transparent"
              aria-label={`${point.label} ending cash ${money(point.endingCash)}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
            />
          ))}
        </div>
        {active ? (
          <div className="pointer-events-none absolute left-1/2 top-3 z-10 w-56 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg dark:border-slate-600 dark:bg-slate-800">
            <p className="font-semibold text-slate-900 dark:text-slate-50">{active.label}</p>
            <p className={cn('mt-1 font-semibold tabular-nums', active.endingCash < 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-50')}>
              Ending cash {money(active.endingCash)}
            </p>
            <p className="tabular-nums text-slate-600 dark:text-slate-300">
              Safety threshold {money(forecast.safetyThreshold)}
            </p>
          </div>
        ) : null}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 bg-sky-700 dark:bg-sky-300" aria-hidden="true" />
          Ending cash
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 border-t-2 border-dashed border-amber-600" aria-hidden="true" />
          Cash safety threshold
        </span>
        <span>$0 cash line</span>
        <span>Red shading marks cash below $0</span>
      </div>
    </div>
  )
}

export default function ScenarioGapCashChart({
  months,
  startingCash,
  cashSafety,
  onStartingCash,
}) {
  const summary = gapCashSummary(months, startingCash, cashSafety)
  const avgTone = summary.avgMonthly < 0 ? 'negative' : 'positive'
  const netTone = summary.netChange < 0 ? 'negative' : 'positive'
  const lowestTone = summary.lowest?.endingCash < 0 ? 'negative' : summary.forecast.lowestIsBelowSafety ? 'neutral' : 'positive'
  const runwayTone = summary.runway.kind === 'burning' || summary.runway.kind === 'depleted' ? 'negative' : 'positive'
  const lowestMonth = summary.lowest ? shortMonthLabel(summary.lowest.key) || summary.lowest.label : '—'

  return (
    <section className="mt-6 rounded-3xl border-2 border-[#1644ED] bg-slate-50 p-4 shadow-sm dark:border-sky-500 dark:bg-slate-950 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1644ED] dark:text-sky-400">At a glance</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Visual Monthly Gap & Cash Cushion Chart
          </h2>
        </div>
        {onStartingCash ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="h-10 rounded-full bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-700"
              onClick={() => onStartingCash(QBO_STARTING_CASH)}
            >
              QBO Bank Cash ($143,908)
            </button>
            <button
              type="button"
              className="h-10 rounded-full bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-700"
              onClick={() => onStartingCash(QBO_NET_LOC_STARTING_CASH)}
            >
              Net of LOC ($69,115)
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Avg Monthly Gap / Surplus"
          value={(
            <>
              {money(summary.avgMonthly)}
              <span className="ml-1 text-lg font-semibold text-slate-500 dark:text-slate-400">$/mo</span>
            </>
          )}
          detail={summary.avgMonthly < 0 ? 'Average monthly cash gap' : 'Average monthly cash surplus'}
          tone={avgTone}
        />
        <KpiCard
          label="12-Month Net Cash Change"
          value={money(summary.netChange)}
          detail="Cumulative surplus or burn over 12 months"
          tone={netTone}
        />
        <KpiCard
          label="Lowest Ending Cash Month"
          value={money(summary.lowest?.endingCash)}
          detail={lowestMonth}
          tone={lowestTone}
        />
        <KpiCard
          label="Cash Runway / Status"
          value={summary.runway.label}
          detail={summary.runway.detail}
          tone={runwayTone}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <GapBarChart rows={summary.forecast.rows} />
        <CashCushionChart forecast={summary.forecast} />
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{COST_SOURCE_FOOTNOTE}</p>
    </section>
  )
}
