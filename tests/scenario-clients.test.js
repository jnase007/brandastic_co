import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'
import {
  SALVIN_YS_PRESET,
  amountInMonth,
  applySalvinYsPreset,
  cashForecast,
  cutAmount,
  makePlan,
  monthLabel,
  monthOptions,
  presetImpact,
  previousMonth,
  salvinYsPresetIsOn,
  scenarioHorizon,
  summarizePlan,
} from '../src/lib/scenarioClients.js'

const clients = [
  { id: 'salvin', name: 'Salvin', monthly: 10500 },
  { id: 'ys', name: 'Young Surgical', monthly: 9100 },
  { id: 'calops', name: 'Calops', monthly: 21000 },
]

test('April 2027 cut keeps March as the last full month and drops 70%', () => {
  assert.equal(previousMonth('2027-04'), '2027-03')
  assert.equal(monthLabel('2027-04'), 'Apr 2027')
  assert.equal(cutAmount(10500, 70), 3150)
  assert.equal(cutAmount(9100, 70), 2730)

  const plan = makePlan({ startMonth: '2027-04', nextAmount: 3150 })
  assert.equal(plan.end, '2027-03')
  assert.equal(plan.nextFrom, '2027-04')
  assert.equal(amountInMonth(10500, '2027-03', plan), 10500)
  assert.equal(amountInMonth(10500, '2027-04', plan), 3150)
  assert.equal(
    summarizePlan(10500, plan),
    '−70% starting Apr 2027 ($10,500 → $3,150/mo)',
  )
})

test('a gap between last month and the new start pays $0 in the empty months', () => {
  const plan = makePlan({ startMonth: '2027-05', nextAmount: 3150, lastMonth: '2027-02' })
  assert.equal(amountInMonth(10500, '2027-02', plan), 10500)
  assert.equal(amountInMonth(10500, '2027-03', plan), 0)
  assert.equal(amountInMonth(10500, '2027-04', plan), 0)
  assert.equal(amountInMonth(10500, '2027-05', plan), 3150)
})

test('Salvin and Young Surgical preset math is $13,720 / mo and $164,640 / year', () => {
  const impact = presetImpact(clients)
  assert.equal(impact.rows.length, 2)
  assert.equal(impact.current, 19600)
  assert.equal(impact.next, 5880)
  assert.equal(impact.monthlyDrop, 13720)
  assert.equal(impact.annualDrop, 164640)

  const applied = applySalvinYsPreset(clients)
  assert.deepEqual(applied.plans.salvin, { end: '2027-03', nextFrom: '2027-04', nextAmount: '3150' })
  assert.deepEqual(applied.plans.ys, { end: '2027-03', nextFrom: '2027-04', nextAmount: '2730' })
  assert.equal(applied.plans.calops, undefined)
  assert.equal(salvinYsPresetIsOn(clients, applied.plans, applied.ends), true)
  assert.equal(SALVIN_YS_PRESET.startMonth, '2027-04')
})

test('month dropdowns cover the 12-month scenarios horizon with readable labels', () => {
  const horizon = scenarioHorizon(new Date(2026, 11, 28), 12)
  assert.equal(horizon[0].label, 'Dec 2026')
  assert.equal(horizon.at(-1).label, 'Nov 2027')
  const options = monthOptions(horizon)
  assert.ok(options.some((row) => row.label === 'Apr 2027'))
  assert.ok(options.some((row) => row.label === 'Mar 2027'))
  assert.equal(options.some((row) => /---------/.test(row.label)), false)
})

test('Clients editor renders month dropdowns, quick cuts, and the Salvin YS preset', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioClientsEditor } = await server.ssrLoadModule('/src/components/ScenarioClientsEditor.jsx')
    const html = renderToString(
      React.createElement(ScenarioClientsEditor, {
        clients,
        clientPlans: {},
        clientEnds: {},
        setClientPlans() {},
        setClientEnds() {},
        horizon: scenarioHorizon(new Date(2026, 11, 28), 12),
      }),
    )
    assert.match(html, /Salvin &amp; YS −70% \(Apr 2027 · Email only\)/)
    assert.match(html, /Reset all/)
    assert.match(html, /Leaves \(\$0\)/)
    assert.match(html, /−50%/)
    assert.match(html, /−70%/)
    assert.match(html, /Custom \$/)
    assert.match(html, /Reset \/ Staying/)
    assert.match(html, /Change starts/)
    assert.match(html, /New monthly amount/)
    assert.match(html, /Apr 2027/)
    assert.match(html, /\$10,500/)
    assert.match(html, /\$9,100/)
    assert.match(html, /\$3,150/)
    assert.match(html, /\$2,730/)
    assert.match(html, /\$13,720/)
    assert.match(html, /\$164,640/)
    assert.equal(html.includes('type="month"'), false)
    assert.equal(html.includes('0 if they leav'), false)
  } finally {
    await server.close()
  }
})

test('cash forecast rolls starting cash forward and flags the lowest or unsafe month', () => {
  const forecast = cashForecast(
    [
      { key: '2026-12', revenue: 100000, cost: 90000 },
      { key: '2027-01', revenue: 100000, cost: 120000 },
      { key: '2027-02', revenue: 80000, cost: 90000 },
    ],
    '75,000',
    '50,000',
  )
  assert.equal(forecast.startingCash, 75000)
  assert.equal(forecast.rows[0].projectedRevenue, 100000)
  assert.equal(forecast.rows[0].projectedExpenses, 90000)
  assert.equal(forecast.rows[0].netCashFlow, 10000)
  assert.equal(forecast.rows[0].endingCash, 85000)
  assert.equal(forecast.rows[1].endingCash, 65000)
  assert.equal(forecast.rows[2].endingCash, 55000)
  assert.equal(forecast.lowest.key, '2027-02')
  assert.equal(forecast.endingCash, 55000)

  const tight = cashForecast(
    [
      { key: '2027-04', revenue: 50000, cost: 80000 },
      { key: '2027-05', revenue: 40000, cost: 80000 },
    ],
    75000,
    50000,
  )
  assert.equal(tight.rows[0].endingCash, 45000)
  assert.equal(tight.rows[0].belowSafety, true)
  assert.equal(tight.rows[1].endingCash, 5000)
  assert.equal(tight.anyNegative, false)

  const broke = cashForecast([{ key: '2027-06', revenue: 10000, cost: 90000 }], 75000, 50000)
  assert.equal(broke.rows[0].endingCash, -5000)
  assert.equal(broke.rows[0].negative, true)
})

test('Cash forecast panel shows starting cash, required columns, and safety labels', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioCashForecast } = await server.ssrLoadModule('/src/components/ScenarioCashForecast.jsx')
    const html = renderToString(
      React.createElement(ScenarioCashForecast, {
        months: [
          { key: '2026-12', label: 'Dec 26', revenue: 171636, cost: 151127 },
          { key: '2027-04', label: 'Apr 27', revenue: 157916, cost: 151127 },
        ],
        startingCash: '75,000',
        cashSafety: '50,000',
        onStartingCash() {},
        onCashSafety() {},
      }),
    )
    assert.match(html, /Starting Cash Balance/)
    assert.match(html, /75,000/)
    assert.match(html, /Editable starting cash/)
    assert.match(html, /Month-by-Month Cash Balance Forecast/)
    assert.match(html, /Projected Revenue/)
    assert.match(html, /Projected Expenses/)
    assert.match(html, /Net Monthly Cash Flow/)
    assert.match(html, /Forecasted Ending Cash Balance/)
    assert.match(html, /Lowest cash month/)
    assert.match(html, /Dec 2026/)
    assert.match(html, /Apr 2027/)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})
