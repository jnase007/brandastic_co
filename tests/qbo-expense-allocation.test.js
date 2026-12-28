import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'
import {
  QBO_EXPENSE_ALLOCATION,
  QBO_EXPENSE_ALLOCATION_LABEL,
  expenseAllocationSummary,
} from '../src/lib/qboExpenseAllocation.js'
import {
  QBO_CONTRACTOR_GROSS,
  QBO_CONTRACTOR_NET,
  allocationBreakdown,
  bucketLineTotal,
  contractorBreakdown,
} from '../src/lib/qboExpenseBreakdown.js'

test('Where the money goes uses forward costs and totals $134,880 after Intuit payoff', () => {
  const summary = expenseAllocationSummary()
  assert.equal(QBO_EXPENSE_ALLOCATION.length, 9)
  assert.equal(summary.total, 134880)
  assert.equal(summary.rows[0].name, 'W-2 employees + payroll tax + Gusto')
  assert.equal(summary.rows[0].amount, 58396)
  assert.equal(summary.rows.find((row) => row.id === 'contractors').amount, 21736)
  assert.equal(summary.rows.find((row) => row.id === 'interest').amount, 255)
  assert.equal(summary.rows.at(-1).name, 'Interest expense')
  assert.equal(summary.rows.at(-1).amount, 255)
  assert.deepEqual(
    summary.rows.map((row) => row.amount),
    [58396, 21928, 21736, 8847, 8564, 7825, 4783, 2546, 255],
  )
  assert.equal(summary.rows.reduce((sum, row) => sum + row.amount, 0), summary.total)
  assert.ok(summary.rows.every((row, index, rows) => index === 0 || rows[index - 1].amount >= row.amount))
  assert.match(QBO_EXPENSE_ALLOCATION_LABEL, /per month/)
  assert.match(QBO_EXPENSE_ALLOCATION_LABEL, /90-day/)
})

test('Where the money goes chart labels every category, monthly amount, percent, and total', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioExpenseAllocation } = await server.ssrLoadModule('/src/components/ScenarioExpenseAllocation.jsx')
    const html = renderToString(React.createElement(MemoryRouter, null, React.createElement(ScenarioExpenseAllocation)))
    assert.match(html, /Where the money goes/)
    assert.match(html, /Per month, 90-day avg/)
    assert.match(html, /QuickBooks 90-day actuals/)
    assert.match(html, /Aug–Oct 2026 average/)
    assert.match(html, /Anthropic excluded/)
    assert.match(html, /Grok\/xAI counted at \$0/)
    assert.match(html, /W-2 employees \+ payroll tax \+ Gusto/)
    assert.match(html, /\$58,396/)
    assert.match(html, /\/mo/)
    assert.match(html, /Contractors/)
    assert.match(html, /\$21,736/)
    assert.match(html, /CF\*Higlobe \$1,723\/mo credit/)
    assert.match(html, /Rent \(to OC Tech Studio, Justin’s own LLC\)/)
    assert.match(html, /\$21,928/)
    assert.match(html, /Software &amp; subscriptions/)
    assert.match(html, /\$8,564/)
    assert.match(html, /After cuts; was \$13,432\/mo/)
    assert.match(html, /Interest expense/)
    assert.match(html, /\$255/)
    assert.match(html, /Intuit Financing \$7,635 is paid off/)
    assert.match(html, /Supplies, auto &amp; QB fees/)
    assert.match(html, /\$7,825/)
    assert.match(html, /Insurance &amp; officer health/)
    assert.match(html, /\$4,783/)
    assert.match(html, /Erin Clancy \(professional fees\)/)
    assert.match(html, /\$2,546/)
    assert.match(html, /Other professional fees &amp; misc/)
    assert.match(html, /\$8,847/)
    assert.match(html, /of total/)
    assert.match(html, /Total monthly expenses/)
    assert.match(html, /\$134,880/)
    assert.match(html, /\/mo · 90-day avg/)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})

test('Contractor allocation nets the Higlobe credit and keeps Gusto unnamed when QuickBooks has no names', () => {
  const breakdown = contractorBreakdown([
    { name: 'Clara', hourly: 25, worker_type: 'contractor', weekly_capacity: 20, role: 'Delivery' },
    { name: 'Carlos Cerda', hourly: 100, worker_type: 'contractor', weekly_capacity: 20, role: 'Paid media' },
    { name: 'Justin Nassie', hourly: 83.9, worker_type: 'employee' },
  ])
  assert.equal(QBO_CONTRACTOR_GROSS, 23459)
  assert.equal(QBO_CONTRACTOR_NET, 21736)
  assert.equal(breakdown.payees.reduce((sum, row) => sum + row.amount, 0), 21736)
  assert.equal(breakdown.payees.find((row) => row.id === 'near').person.name, 'Clara')
  assert.equal(breakdown.gustoUnnamed.name, 'Gusto contractor (unnamed in QuickBooks)')
  assert.equal(breakdown.gustoPeople.some((row) => row.name === 'Carlos Cerda'), true)
  assert.equal(breakdown.gustoPeople.some((row) => row.name === 'Clara'), false)
})

test('Allocation sub-lines stay inside each bucket and use the corrected interest, software, and W-2 rows', () => {
  const breakdown = allocationBreakdown({
    laborRows: [
      { name: 'Justin Nassie', hourly: 83.9, worker_type: 'employee' },
      { name: 'Sandy Ortiz', hourly: 63.7, worker_type: 'employee' },
      { name: 'Aimee McAfee', hourly: 40.64, worker_type: 'employee' },
      { name: 'Chloe Uyehara', hourly: 30.96, worker_type: 'employee' },
      { name: 'Maxwell Gilbert', hourly: 42.12, worker_type: 'employee' },
      { name: "Samantha O'Leary", hourly: 57.46, worker_type: 'employee' },
      { name: 'Stacy Williams', hourly: 45.19, worker_type: 'employee' },
      { name: 'Carlos Cerda', hourly: 100, worker_type: 'contractor', weekly_capacity: 20 },
    ],
  })

  const interest = breakdown.categories.find((row) => row.category.id === 'interest')
  assert.deepEqual(interest.items.map((row) => row.amount), [226, 29])
  assert.equal(interest.items.some((row) => /SBA|Parents|Intuit Financing/.test(row.name)), false)
  assert.equal(bucketLineTotal(interest.items), 255)

  const software = breakdown.categories.find((row) => row.category.id === 'software')
  assert.equal(software.items[0].name, 'Edit Crew')
  assert.equal(software.items.at(-1).name, 'Other software (remainder)')
  assert.equal(bucketLineTotal(software.items), 8564)

  const supplies = breakdown.categories.find((row) => row.category.id === 'supplies')
  assert.equal(bucketLineTotal(supplies.items), 7825)
  const insurance = breakdown.categories.find((row) => row.category.id === 'insurance')
  assert.equal(bucketLineTotal(insurance.items), 4783)
  const other = breakdown.categories.find((row) => row.category.id === 'other-pro')
  assert.equal(other.items[0].name, 'Details in QuickBooks')
  assert.equal(bucketLineTotal(other.items), 8847)

  const w2 = breakdown.categories.find((row) => row.category.id === 'w2')
  assert.equal(w2.items.filter((row) => row.planned).length, 7)
  assert.equal(w2.items.some((row) => row.name === 'Aimee McAfee'), true)
  assert.equal(w2.items.some((row) => row.name === 'Stacy Williams'), true)
  assert.ok(bucketLineTotal(w2.items) <= 58396)

  for (const block of breakdown.categories) {
    if (block.category.id === 'contractors' || block.category.id === 'w2') continue
    assert.ok(bucketLineTotal(block.items) <= block.category.amount)
  }
})

test('Monthly snapshot labels revenue, costs, gap, and cash cushion', { timeout: 60000 }, async () => {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: ScenarioTopSummary } = await server.ssrLoadModule('/src/components/ScenarioTopSummary.jsx')
    const html = renderToString(React.createElement(ScenarioTopSummary, {
      monthlyRevenue: 171636,
      monthlyCosts: 151127,
      monthlyGap: 20509,
      cashCushion: '143,908',
    }))
    assert.match(html, /Monthly revenue/)
    assert.match(html, /\$171,636/)
    assert.match(html, /Monthly costs/)
    assert.match(html, /\$151,127/)
    assert.match(html, /Monthly gap/)
    assert.match(html, /\$20,509/)
    assert.match(html, /Cash cushion/)
    assert.match(html, /\$143,908/)
    assert.equal(html.includes('●'), false)
  } finally {
    await server.close()
  }
})
