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
  cashRunwayStatus,
  clientIsExcludedFromCash,
  compactMoney,
  gapCashSummary,
  cutAmount,
  defaultCashExcluded,
  excludedCashSummary,
  makePlan,
  monthLabel,
  monthOptions,
  parseRosterRate,
  presetImpact,
  previousMonth,
  rosterMonthlyAmount,
  salvinYsPresetIsOn,
  scenarioClientsFromRoster,
  scenarioHorizon,
  setCashExclusion,
  shortMonthLabel,
  splitCashForecastClients,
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
    assert.match(html, /Reset \/ Staying/)
    assert.match(html, /Exclude/)
    assert.match(html, /Hours/)
    assert.match(html, /Billable rate/)
    assert.match(html, /Change starts/)
    assert.match(html, /New Monthly Amount \(\$\)/)
    assert.equal(html.includes('Leaves ($0)'), false)
    assert.equal(html.includes('−50%'), false)
    assert.equal(html.includes('Custom $'), false)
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
    assert.match(html, /QBO Bank Cash \(\$143,908\)/)
    assert.match(html, /Net of LOC \(\$69,115\)/)
    assert.match(html, /QuickBooks Online · Dec 28, 2026/)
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

const liveRoster = [
  { id: 'adopt', client: 'Adopt-A-Hwy', allocated: '33', rate: '$175' },
  { id: 'tristar', client: 'American Tri-Star Insurance', allocated: '25', rate: '$180' },
  { id: 'brandastic', client: 'Brandastic', allocated: '170', rate: '' },
  { id: 'calops', client: 'CalOps', allocated: '120', rate: '$150' },
  { id: 'crummack', client: 'Crummack Huseby', allocated: '20', rate: '$175' },
  { id: 'dhar', client: 'Dhar Mann', allocated: '34', rate: '$174' },
  { id: 'dental', client: 'Dental Smart Solutions', allocated: '60', rate: '$130' },
  { id: 'defy', client: 'DEFY (Strategic Retail Partners)', allocated: '50', rate: '$175' },
  { id: 'friar', client: 'Friar Tux', allocated: '55', rate: '$153' },
  { id: 'grandslam', client: 'Grand Slam Tennis', allocated: '10', rate: '$175' },
  { id: 'heart', client: 'Heart Christian Academy', allocated: '30', rate: '$175' },
  { id: 'ipa', client: 'IPA 1031', allocated: '9', rate: '$289' },
  { id: 'jbwhite', client: 'JB White DDS', allocated: '20', rate: '$175' },
  { id: 'labtech', client: 'LabTech Supply', allocated: '35', rate: '$175' },
  { id: 'monob', client: 'Mono B Clothing', allocated: '28', rate: '$179' },
  { id: 'morehouse', client: 'Morehouse Foods', allocated: '35', rate: '$179' },
  { id: 'nordic-paid', client: 'Nordic Sauna Paid Social', allocated: '10', rate: '$175' },
  { id: 'nordic-seo', client: 'Nordic Sauna SEO', allocated: '10', rate: '$175' },
  { id: 'revel', client: 'Revel Private Wealth', allocated: '28', rate: '$161' },
  { id: 'rogers', client: 'Rogers | Beltran', allocated: '15', rate: '$175' },
  { id: 'salvin', client: 'Salvin', allocated: '28', rate: '$175' },
  { id: 'top', client: 'Top Greener', allocated: '14', rate: '$179' },
  { id: 'ys', client: 'Young Surgical', allocated: '28', rate: '$175' },
  { id: 'wearparts', client: 'Wearparts', allocated: '15', rate: '$175' },
]

test('Salvin and Young Surgical Brand Care retainers cut 70% to $2,940 / mo combined', () => {
  const rosterClients = scenarioClientsFromRoster(liveRoster)
  const impact = presetImpact(rosterClients)
  assert.equal(impact.rows.length, 2)
  assert.equal(impact.rows.find((row) => row.name === 'Salvin').current, 4900)
  assert.equal(impact.rows.find((row) => row.name === 'Young Surgical').current, 4900)
  assert.equal(impact.rows.find((row) => row.name === 'Salvin').next, 1470)
  assert.equal(impact.rows.find((row) => row.name === 'Young Surgical').next, 1470)
  assert.equal(impact.rows.find((row) => row.name === 'Salvin').drop, 3430)
  assert.equal(impact.current, 9800)
  assert.equal(impact.next, 2940)
  assert.equal(impact.monthlyDrop, 6860)
  assert.equal(impact.annualDrop, 82320)
})

test('Brand Care roster monthly dollars use each client billable rate, not a flat $175', () => {
  assert.equal(parseRosterRate('$150'), 150)
  assert.equal(parseRosterRate(''), 0)
  assert.equal(rosterMonthlyAmount(120, 150), 18000)
  assert.equal(rosterMonthlyAmount(60, 130), 7800)
  assert.equal(rosterMonthlyAmount(34, 174), 5916)
  assert.equal(rosterMonthlyAmount(9, 289), 2601)
  assert.equal(rosterMonthlyAmount(170, 0), 0)

  const clients = scenarioClientsFromRoster(liveRoster)
  assert.equal(clients.length, 24)
  assert.equal(clients.find((row) => row.name === 'CalOps').monthly, 18000)
  assert.equal(clients.find((row) => row.name === 'Brandastic').monthly, 0)
  const baseline = clients.reduce((sum, row) => sum + row.monthly, 0)
  assert.equal(baseline, 118723)
})

test('default cash exclusions cover Brandastic, Focus Formula, Comply, Project Hunter, and $0 rates', () => {
  assert.equal(defaultCashExcluded({ name: 'Brandastic', rate: 0, monthly: 0 }), true)
  assert.equal(defaultCashExcluded({ name: 'Focusformlua.co', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'Focus Formula', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'Comply Capital', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'Comply', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'Projecthunter.ai', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'Project Hunter', rate: 175, monthly: 5250 }), true)
  assert.equal(defaultCashExcluded({ name: 'CalOps', rate: 150, monthly: 18000 }), false)
  assert.equal(defaultCashExcluded({ name: 'Zero Rate Co', rate: 0, monthly: 0 }), true)

  const clients = scenarioClientsFromRoster(liveRoster)
  const split = splitCashForecastClients(clients, { byId: {} })
  assert.deepEqual(split.excluded.map((row) => row.name), ['Brandastic'])
  assert.equal(split.included.length, 23)
  assert.equal(split.included.reduce((sum, row) => sum + row.monthly, 0), 118723)

  const summary = excludedCashSummary(clients, { byId: {} })
  assert.equal(summary.count, 1)
  assert.equal(summary.monthly, 0)

  const reincluded = setCashExclusion({ byId: {} }, 'brandastic', false)
  assert.equal(clientIsExcludedFromCash(clients.find((row) => row.id === 'brandastic'), reincluded), false)
  const extraExcluded = setCashExclusion({ byId: {} }, 'calops', true)
  assert.equal(clientIsExcludedFromCash(clients.find((row) => row.id === 'calops'), extraExcluded), true)
  assert.equal(excludedCashSummary(clients, extraExcluded).monthly, 18000)
})

test('Clients editor lists Brand Care hours and rates and parks default exclusions', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioClientsEditor } = await server.ssrLoadModule('/src/components/ScenarioClientsEditor.jsx')
    const html = renderToString(
      React.createElement(ScenarioClientsEditor, {
        clients: scenarioClientsFromRoster(liveRoster),
        clientPlans: {},
        clientEnds: {},
        setClientPlans() {},
        setClientEnds() {},
        horizon: scenarioHorizon(new Date(2026, 11, 28), 12),
        cashExclusions: { byId: {} },
        onExcludeClient() {},
        onIncludeClient() {},
      }),
    )
    assert.match(html, /Brand Care roster/)
    assert.match(html, /CalOps/)
    assert.match(html, /120 hrs/)
    assert.match(html, /\$150\/hr/)
    assert.match(html, /\$18,000/)
    assert.match(html, /\$4,900/)
    assert.match(html, /\$1,470/)
    assert.match(html, /\$6,860/)
    assert.match(html, /\$82,320/)
    assert.match(html, /\$2,940/)
    assert.match(html, /\$130\/hr/)
    assert.match(html, /Exclude/)
    assert.match(html, /Excluded from cash forecast \(non-paying \/ internal\)/)
    assert.match(html, /Brandastic/)
    assert.match(html, /Include/)
    assert.equal(html.includes('Focusformlua.co'), false)
    assert.equal(html.includes('Comply Capital'), false)
    assert.equal(html.includes('Projecthunter.ai'), false)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})

test('QBO starting cash defaults replace the old $75,000 placeholder', async () => {
  const { isUnsetStartingCash, startingCashOrQboDefault, QBO_STARTING_CASH } = await import('../src/lib/qboSnapshot.js')
  assert.equal(isUnsetStartingCash(''), true)
  assert.equal(isUnsetStartingCash('75,000'), true)
  assert.equal(isUnsetStartingCash('143,908'), false)
  assert.equal(startingCashOrQboDefault('75,000'), QBO_STARTING_CASH)
  assert.equal(startingCashOrQboDefault('80,000'), '80,000')
  const { otherMonthlyOrQboDefault, overheadOrSettingsDefault, QBO_OTHER_MONTHLY } = await import('../src/lib/qboSnapshot.js')
  assert.equal(otherMonthlyOrQboDefault(''), QBO_OTHER_MONTHLY)
  assert.equal(otherMonthlyOrQboDefault('9,000'), '9,000')
  assert.equal(overheadOrSettingsDefault(''), '0')
  assert.equal(overheadOrSettingsDefault('50,000'), '0')
  assert.equal(overheadOrSettingsDefault('40,000'), '0')
  assert.equal(overheadOrSettingsDefault('42,000'), '42,000')
})

test('QBO snapshot panels show labeled cash, invoicing, burn, and debt figures', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const snapshot = await server.ssrLoadModule('/src/components/ScenarioQboSnapshot.jsx')
    const cashHtml = renderToString(React.createElement(snapshot.ScenarioQboCashStrip))
    const invoiceHtml = renderToString(React.createElement(snapshot.ScenarioQboInvoicingCompare, {
      rosterMonthly: 118723,
      payingClients: 23,
    }))
    const debtHtml = renderToString(React.createElement(snapshot.ScenarioQboCushionDebt))
    assert.match(cashHtml, /QuickBooks Online · Dec 28, 2026/)
    assert.match(cashHtml, /Positive Bank Cash/)
    assert.match(cashHtml, /\$143,908/)
    assert.match(cashHtml, /Brandastic Line of Credit/)
    assert.match(cashHtml, /-\$74,794/)
    assert.match(cashHtml, /Net Bank Cash after LOC/)
    assert.match(cashHtml, /\$69,115/)
    assert.match(cashHtml, /Accounts Receivable/)
    assert.match(cashHtml, /\$94,164/)
    assert.match(cashHtml, /\$62,676/)
    assert.match(cashHtml, /Credit Card Balances/)
    assert.match(cashHtml, /\$37,988/)
    assert.match(cashHtml, /Operating Checking/)
    assert.match(invoiceHtml, /Brand Care roster baseline/)
    assert.match(invoiceHtml, /\$118,723/)
    assert.match(invoiceHtml, /Sep 2026/)
    assert.match(invoiceHtml, /\$128,801/)
    assert.match(invoiceHtml, /Oct 2026/)
    assert.match(invoiceHtml, /\$127,516/)
    assert.match(invoiceHtml, /Nov 2026/)
    assert.match(invoiceHtml, /\$134,446/)
    assert.match(invoiceHtml, /Dec 1–28, 2026/)
    assert.match(invoiceHtml, /\$146,371/)
    assert.match(invoiceHtml, /\$134,230/)
    assert.match(invoiceHtml, /\$15,507/)
    assert.match(invoiceHtml, /QBO Sep–Nov avg above Brand Care roster/)
    assert.match(invoiceHtml, /\$11,531/)
    assert.match(invoiceHtml, /\$130,254/)
    assert.match(invoiceHtml, /\$20,076/)
    assert.match(debtHtml, /Bank cash burn/)
    assert.match(debtHtml, /-\$22,350/)
    assert.match(debtHtml, /6.4 months/)
    assert.match(debtHtml, /3.1 months/)
    assert.match(debtHtml, /SBA Loan \(Brandastic\)/)
    assert.match(debtHtml, /\$1,641,947/)
    assert.match(debtHtml, /Parents’ Loan \(Personal\)/)
    assert.match(debtHtml, /\$195,374/)
    assert.match(debtHtml, /Implied Total Monthly P&amp;L Cost/)
    assert.match(debtHtml, /\$137,712/)
    assert.match(debtHtml, /\$132,456/)
    assert.match(debtHtml, /\$119,512/)
    assert.match(debtHtml, /\$152,981/)
    assert.match(debtHtml, /\$140,642/)
    assert.match(debtHtml, /\$9,904/)
    assert.match(debtHtml, /profile_info_required/)
    assert.match(debtHtml, /Adding Industry in QuickBooks Company Settings/)
    assert.equal(cashHtml.includes('●'), false)
    assert.equal(invoiceHtml.includes('●'), false)
    assert.equal(debtHtml.includes('●'), false)
  } finally {
    await server.close()
  }
})

test('gap and cash summary reports average surplus, net change, lowest month, and runway', () => {
  assert.equal(compactMoney(5400), '+$5.4K')
  assert.equal(compactMoney(-11200), '-$11.2K')
  assert.equal(shortMonthLabel('2026-12'), 'Dec 26')
  assert.equal(shortMonthLabel('Jan 2027'), 'Jan 27')

  const surplus = gapCashSummary(
    [
      { key: '2026-12', revenue: 100000, cost: 90000 },
      { key: '2027-01', revenue: 110000, cost: 90000 },
      { key: '2027-02', revenue: 105000, cost: 90000 },
    ],
    '143,908',
    '50,000',
  )
  assert.equal(surplus.avgMonthly, 15000)
  assert.equal(surplus.netChange, 45000)
  assert.equal(surplus.lowest.key, '2026-12')
  assert.equal(surplus.lowest.endingCash, 153908)
  assert.equal(surplus.runway.label, 'Above safety')

  const belowSafety = gapCashSummary(
    [
      { key: '2027-04', revenue: 50000, cost: 80000 },
      { key: '2027-05', revenue: 90000, cost: 80000 },
    ],
    75000,
    50000,
  )
  assert.equal(belowSafety.avgMonthly, -10000)
  assert.equal(belowSafety.lowest.endingCash, 45000)
  assert.equal(belowSafety.runway.kind, 'burning')
  assert.ok(belowSafety.runway.months > 2)

  const broke = cashRunwayStatus(cashForecast(
    [{ key: '2027-06', revenue: 10000, cost: 90000 }],
    75000,
    50000,
  ))
  assert.equal(broke.kind, 'burning')
  assert.equal(broke.months.toFixed(1), '0.9')
  assert.match(broke.label, /months/)
})

test('Gap and cash chart panel shows KPI labels, both charts, and QBO cash buttons', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioGapCashChart } = await server.ssrLoadModule('/src/components/ScenarioGapCashChart.jsx')
    const html = renderToString(
      React.createElement(ScenarioGapCashChart, {
        months: [
          { key: '2026-12', label: 'Dec 26', revenue: 171636, cost: 151127 },
          { key: '2027-01', label: 'Jan 27', revenue: 140000, cost: 160000 },
          { key: '2027-04', label: 'Apr 27', revenue: 157916, cost: 151127 },
        ],
        startingCash: '143,908',
        cashSafety: '50,000',
        onStartingCash() {},
      }),
    )
    assert.match(html, /Visual Monthly Gap &amp; Cash Cushion Chart/)
    assert.match(html, /Avg Monthly Gap \/ Surplus/)
    assert.match(html, /\$\/mo/)
    assert.match(html, /12-Month Net Cash Change/)
    assert.match(html, /Lowest Ending Cash Month/)
    assert.match(html, /Cash Runway \/ Status/)
    assert.match(html, /Monthly Cash Gap \/ Surplus/)
    assert.match(html, /Forecasted Ending Cash Cushion/)
    assert.match(html, /\$0 break-even/)
    assert.match(html, /Cash safety threshold/)
    assert.match(html, /QBO Bank Cash \(\$143,908\)/)
    assert.match(html, /Net of LOC \(\$69,115\)/)
    assert.match(html, /Dec 26/)
    assert.match(html, /Jan 27/)
    assert.match(html, /Apr 27/)
    assert.match(html, /\+\$20\.5K/)
    assert.match(html, /-\$20\.0K/)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})
