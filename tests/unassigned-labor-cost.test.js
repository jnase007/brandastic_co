import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'
import { mergeLiveTeam } from '../src/lib/estimator.js'
import {
  isUnassignedRate,
  weeklyCapacityForSave,
  withUnassignedRate,
} from '../src/lib/unassignedRate.js'

const bounds = {
  asOf: '2026-12-21',
  quarterStart: '2026-10-01',
  monthStart: '2026-12-01',
}

const client = {
  slug: 'acme',
  name: 'Acme',
  budgetAmount: 1500,
  allocatedHours: 10,
  billableRate: 150,
  renewalKind: 'mtm',
  renewalDate: null,
  renewalMonth: 12,
  renewalLabel: 'Month to month',
  contractStart: '2026-01-01',
  contractEnd: '2026-12-31',
}


test('withUnassignedRate adds a $50 row with 0 weekly hours and keeps other rates', () => {
  const rows = withUnassignedRate([
    { name: 'Clara', hourly: 25, worker_type: 'contractor', weekly_capacity: 20 },
    { name: 'Sandy Ortiz', hourly: 63.7, worker_type: 'employee', weekly_capacity: 40 },
  ])
  assert.equal(rows.length, 3)
  assert.equal(rows[0].hourly, 25)
  assert.equal(rows[1].hourly, 63.7)
  const unassigned = rows.find((row) => isUnassignedRate(row.name))
  assert.equal(unassigned.hourly, 50)
  assert.equal(unassigned.weekly_capacity, 0)
  assert.equal(unassigned.show_on_announcements, false)
})

test('withUnassignedRate keeps an existing Unassigned hourly cost', () => {
  const rows = withUnassignedRate([
    { name: 'Unassigned', hourly: 55, worker_type: 'contractor', weekly_capacity: null },
  ])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].hourly, 55)
  assert.equal(rows[0].weekly_capacity, 0)
})

test('weekly hours save keeps 0 for Unassigned and 40 for a blank person', () => {
  assert.equal(weeklyCapacityForSave({ name: 'Unassigned', weeklyCapacity: 0 }), 0)
  assert.equal(weeklyCapacityForSave({ name: 'Unassigned', weeklyCapacity: '' }), 0)
  assert.equal(weeklyCapacityForSave({ name: 'Clara', weeklyCapacity: '' }), 40)
  assert.equal(weeklyCapacityForSave({ name: 'Clara', weeklyCapacity: 20 }), 20)
})

test('estimator live team uses the People Unassigned rate once', () => {
  const live = mergeLiveTeam([
    { name: 'Aimee McAfee', hourly: 41, worker_type: 'employee' },
    { name: 'Unassigned', hourly: 50, worker_type: 'contractor' },
  ])
  assert.equal(live.filter((person) => /unassigned/i.test(person.name)).length, 1)
  assert.equal(live.find((person) => person.id === 'unassigned').rate, 50)
  assert.equal(live.find((person) => person.id === 'aimee').rate, 41)
})

function ensureLocalStorage() {
  if (globalThis.localStorage) return
  const store = new Map()
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)) },
    removeItem: (key) => { store.delete(key) },
  }
}

test('Unassigned Tempo hours are costed at $50 on Profitability', { timeout: 60000 }, async () => {
  ensureLocalStorage()
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { findCostRate, directProfit } = await server.ssrLoadModule('/src/lib/profitability.ts')
    const { applyProfitInputs } = await server.ssrLoadModule('/src/lib/laborRates.js')
    const rates = [
      { name: 'Clara', hourly: 25 },
      { name: 'Unassigned', hourly: 50 },
    ]
    assert.equal(findCostRate('Unassigned', rates)?.hourly, 50)
    assert.equal(findCostRate('Clara', rates)?.hourly, 25)
    assert.equal(findCostRate('Unassigned', [{ name: 'Clara', hourly: 25 }]), null)

    const costed = directProfit(
      [client],
      [{
        id: '1',
        clientSlug: 'acme',
        date: '2026-12-02',
        member: 'Unassigned',
        taskId: 't1',
        task: 'Work',
        description: 'Logged time',
        minutes: 120,
        cost: 0,
      }],
      rates,
      'month',
      bounds,
      null,
      10,
    )
    assert.equal(costed.labor, 100)
    assert.equal(costed.uncostedHours, 0)

    const uncosted = directProfit(
      [client],
      [{
        id: '1',
        clientSlug: 'acme',
        date: '2026-12-02',
        member: 'Unassigned',
        taskId: 't1',
        task: 'Work',
        description: 'Logged time',
        minutes: 60,
        cost: 0,
      }],
      [{ name: 'Clara', hourly: 25 }],
      'month',
      bounds,
      null,
      10,
    )
    assert.equal(uncosted.labor, 0)
    assert.equal(uncosted.uncostedHours, 1)

    const data = applyProfitInputs(
      { costRates: [], monthlyOverhead: 40000 },
      withUnassignedRate([{ name: 'Clara', hourly: 25, worker_type: 'contractor', weekly_capacity: 20 }]),
      40000,
    )
    assert.equal(findCostRate('Unassigned', data.costRates)?.hourly, 50)
    assert.equal(data.monthlyOverhead, 40000)
    assert.equal(data.costRates.find((rate) => rate.name === 'Clara').hourly, 25)
  } finally {
    await server.close()
  }
})

test('People page shows Unassigned at $50 with 0 weekly hours and no added monthly cost', { timeout: 60000 }, async () => {
  ensureLocalStorage()
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  })
  try {
    const { default: LaborRates } = await server.ssrLoadModule('/src/components/LaborRates.jsx')
    const html = renderToString(
      React.createElement(LaborRates, {
        alwaysOpen: true,
        rows: withUnassignedRate([
          {
            id: 'clara',
            name: 'Clara',
            hourly: 25,
            worker_type: 'contractor',
            weekly_capacity: 20,
            show_on_announcements: true,
          },
        ]),
        fallback: [],
        overhead: 40000,
        fallbackOverhead: 40000,
        missing: false,
        overheadMissing: false,
        onSaved() {},
      }),
    )
    assert.match(html, /Unassigned/)
    assert.match(html, /Weekly hours for Unassigned/)
    assert.match(html, /Hourly cost for Unassigned/)
    assert.match(html, /value="0"/)
    assert.match(html, /value="50"/)
    const claraOnly = renderToString(
      React.createElement(LaborRates, {
        alwaysOpen: true,
        rows: [{
          id: 'clara',
          name: 'Clara',
          hourly: 25,
          worker_type: 'contractor',
          weekly_capacity: 20,
          show_on_announcements: true,
        }],
        fallback: [],
        overhead: 40000,
        fallbackOverhead: 40000,
        missing: false,
        overheadMissing: false,
        onSaved() {},
      }),
    )
    const monthly = (markup) => markup.match(/Monthly<\/p>\s*<p class="text-3xl[^"]*">([^<]+)/)?.[1]
    assert.equal(monthly(html), monthly(claraOnly))
  } finally {
    await server.close()
  }
})
