import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'
import {
  COMPANY_MONTHLY_COST_BASE,
  COST_SOURCE_FOOTNOTE,
  QBO_ALLOCATION_TOTAL,
  QBO_SBA_MONTHLY_PAYMENT,
  companyMonthCost,
  rosterChangeCost,
} from '../src/lib/companyCosts.js'
import { buildScenarioProjection, extraCostsOrZero, gapBreakdownLines } from '../src/lib/scenarioProjection.js'
import { QBO_DEBTS } from '../src/lib/qboSnapshot.js'

test('company costs use the QuickBooks allocation plus one SBA payment', () => {
  assert.equal(QBO_ALLOCATION_TOTAL, 134880)
  assert.equal(QBO_SBA_MONTHLY_PAYMENT, 9904)
  assert.equal(COMPANY_MONTHLY_COST_BASE, 144784)
  assert.equal(QBO_DEBTS.sbaMonthlyPayment, 9904)
  const december = companyMonthCost({ month: '2026-12' })
  const january = companyMonthCost({ month: '2027-01' })
  assert.equal(december.allocation, 134880)
  assert.equal(december.sba, 9904)
  assert.equal(december.intuit, 7635)
  assert.equal(december.total, 152419)
  assert.equal(january.intuit, 0)
  assert.equal(january.total, 144784)
  assert.match(COST_SOURCE_FOOTNOTE, /allocation \$134,880/)
  assert.match(COST_SOURCE_FOOTNOTE, /Intuit loan paid off, final payment Dec 2026/)
  assert.match(COST_SOURCE_FOOTNOTE, /SBA EIDL payment \$9,904/)
})

test('roster wages already in the QuickBooks average are not added again', () => {
  const people = [
    { name: 'Justin Nassie', hourly: 83.9, worker_type: 'employee', start_date: '2018-01-01' },
    { name: 'New Hire', hourly: 40, worker_type: 'employee', start_date: '2026-11-15' },
    { name: 'Leaver', hourly: 30, worker_type: 'employee', start_date: '2024-01-01', end_date: '2026-11' },
  ]
  assert.equal(rosterChangeCost(people, '2026-10'), 0)
  const november = rosterChangeCost(people, '2026-11')
  assert.ok(november > 0)
  const december = rosterChangeCost(people, '2026-12')
  assert.ok(december < november)
  const costs = companyMonthCost({ people, month: '2026-12' })
  assert.equal(costs.total, 134880 + 9904 + 7635 + december)
})

test('scenario gap uses allocation costs and ignores old overhead defaults', () => {
  assert.equal(extraCostsOrZero('50,000', ''), '0')
  const projection = buildScenarioProjection({
    cashClients: [{ id: 'calops', monthly: 18000 }],
    otherMonthly: '11,531',
    extraCosts: '0',
    sbaPayment: '9904',
    now: new Date(2026, 11, 28),
  })
  assert.equal(projection.months[0].key, '2026-12')
  assert.equal(Math.round(projection.months[0].cost), 152419)
  assert.equal(projection.months[1].key, '2027-01')
  assert.equal(Math.round(projection.months[1].cost), 144784)
  assert.equal(Math.round(projection.forwardCost), 144784)
  assert.equal(Math.round(projection.forwardRevenue), 143474)
  assert.equal(Math.round(projection.forwardProfit), 143474 - 144784)
  assert.equal(Math.round(projection.avgRevenue), 143474)
  const empty = buildScenarioProjection({
    cashClients: [],
    otherMonthly: '11,531',
    extraCosts: '0',
    sbaPayment: '9904',
    now: new Date(2026, 11, 28),
  })
  assert.equal(Math.round(empty.avgRevenue), 143474)
  assert.equal(Math.round(empty.forwardCost), 144784)
  assert.equal(Math.round(empty.months[0].cost), 152419)
  const lines = gapBreakdownLines({ revenue: 143474, sba: 9904, gap: 143474 - 144784 })
  assert.equal(lines.find((line) => line.id === 'interest').amount, 255)
  assert.equal(lines.find((line) => line.id === 'sba').amount, 9904)
  assert.equal(lines.some((line) => /parent/i.test(line.label)), false)
  assert.equal(lines.at(-1).amount, 143474 - 144784)
})

test('gap breakdown and cost footnotes render the shared cost source', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioGapBreakdown } = await server.ssrLoadModule('/src/components/ScenarioGapBreakdown.jsx')
    const html = renderToString(React.createElement(ScenarioGapBreakdown, {
      lines: gapBreakdownLines({ revenue: 143474, sba: 9904 }),
    }))
    assert.match(html, /What’s in this gap/)
    assert.match(html, /Monthly revenue/)
    assert.match(html, /W-2 employees \+ payroll tax \+ Gusto/)
    assert.match(html, /SBA EIDL payment/)
    assert.match(html, /Intuit Financing is paid off/)
    assert.match(html, /Monthly gap/)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})
