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
  assert.equal(snapshot.parents, 7500)
  assert.equal(snapshot.todayEverythingPaid, -1310)
  assert.equal(snapshot.leasedWithoutRent, 20618)
  assert.equal(snapshot.tenantRent, 10000)
  assert.equal(snapshot.officeLeasedOut, 8690)
  const editedParents = buildBreakEvenSnapshot({ parents: 13000 })
  assert.equal(editedParents.todayEverythingPaid, -1310)
  assert.equal(editedParents.officeLeasedOut, 8690)
  const editedRent = buildBreakEvenSnapshot({ tenantRent: 12000 })
  assert.equal(editedRent.officeLeasedOut, 10690)
  assert.equal(snapshot.raiseCost, 1436)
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
      parents: 7500,
      parentsInput: '7,500',
      tenantRent: 10000,
      tenantRentInput: '10,000',
    }))
    assert.match(html, /Break-even \$144,784\/mo/)
    assert.match(html, /Billing \$143,474\/mo/)
    assert.match(html, /Today, everything paid \(SBA loan, rent to OC Tech Studio, all salaries; parents covered from Justin(?:'|&#x27;)s pay\/rent\): -\$1,310 per month/)
    assert.match(html, /Office leased out \(overall, you \+ building\): -\$1,310 \+ tenant rent = \+\$8,690 per month/)
    assert.match(html, /Brandastic alone: \+\$20,618 \(no rent\), but your building stops receiving \$21,928, so overall you gain only the tenant(?:'|&#x27;)s rent\. The Suite 235 mortgage is paid from building rent either way\./)
    assert.match(html, /Tenant rent/)
    assert.match(html, /10,000/)
    assert.match(html, /Parents’ payment/)
    assert.match(html, /7,500/)
    assert.match(html, /informational only/)
    assert.equal(html.includes('+$13,118'), false)
    assert.equal(html.includes('-$8,810'), false)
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
