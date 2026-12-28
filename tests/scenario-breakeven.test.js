import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'
import { buildBreakEvenSnapshot, companyBreakEvenMonthly, forecastMonthlyRevenue } from '../src/lib/scenarioBreakEven.js'
import { QBO_DEC_BILLING, QBO_DEC_INVOICED, QBO_DEC_LATE_FEES } from '../src/lib/qboSnapshot.js'

test('December billing excludes late fees and break-even drops the paid-off Intuit payment', () => {
  assert.equal(QBO_DEC_INVOICED, 146371)
  assert.equal(QBO_DEC_LATE_FEES, 2897)
  assert.equal(QBO_DEC_BILLING, 143474)
  assert.equal(companyBreakEvenMonthly(), 144784)
  assert.equal(forecastMonthlyRevenue({ retainerMonthly: 0, baselineRetainerMonthly: 0 }), 143474)
  assert.equal(forecastMonthlyRevenue({ retainerMonthly: 18000, baselineRetainerMonthly: 18000 }), 143474)
})

test('monthly snapshot rows are computed from billing, costs, rent, and parents', () => {
  const snapshot = buildBreakEvenSnapshot()
  assert.equal(snapshot.breakEven, 144784)
  assert.equal(snapshot.revenue, 143474)
  assert.equal(snapshot.shortfall, 1310)
  assert.equal(snapshot.parents, 13000)
  assert.deepEqual(snapshot.rows.map((row) => row.amount), [-14310, -1310, 7618, 20618])
  const edited = buildBreakEvenSnapshot({ parents: 7500 })
  assert.deepEqual(edited.rows.map((row) => row.amount), [-8810, -1310, 13118, 20618])
  assert.equal(snapshot.raiseCost, 1436)
  assert.equal(snapshot.rows.some((row) => /enclave/i.test(row.label)), false)
})

test('break-even headline and snapshot render the corrected monthly figures', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioBreakEven } = await server.ssrLoadModule('/src/components/ScenarioBreakEven.jsx')
    const html = renderToString(React.createElement(ScenarioBreakEven, {
      revenue: 143474,
      costs: 144784,
      rent: 21928,
      parents: 13000,
      parentsInput: '13,000',
    }))
    assert.match(html, /Break-even: \$144,784\/mo/)
    assert.match(html, /Billing: \$143,474\/mo/)
    assert.match(html, /Short: \$1,310\/mo/)
    assert.match(html, /Parents’ payment/)
    assert.match(html, /13,000/)
    assert.match(html, /-\$14,310/)
    assert.match(html, /-\$1,310/)
    assert.match(html, /\+\$7,618/)
    assert.match(html, /\+\$20,618/)
    assert.match(html, /per month/)
    assert.match(html, /Feb 4% raises cost -\$1,436/)
    assert.match(html, /parents’ payment is Justin’s personal obligation/)
    assert.match(html, /Intuit loan paid off, final payment Dec 2026\./)
    assert.equal(html.includes('●'), false)
    assert.equal(html.includes('-$140'), false)
    assert.equal(/Enclave pending/i.test(html), false)
  } finally {
    await server.close()
  }
})
