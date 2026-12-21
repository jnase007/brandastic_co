import assert from 'node:assert/strict'
import test from 'node:test'
import {
  classifyProfitCache,
  formatCachedAsOf,
  profitabilityStaleMessage,
} from '../src/lib/profitabilityCachePolicy.js'

const TODAY = '2026-12-21'

function entry(asOf, at = Date.parse(`${asOf || TODAY}T12:00:00Z`)) {
  return { at, data: { bounds: asOf ? { asOf } : {}, clients: [] } }
}

test('a snapshot from yesterday paints immediately and a November snapshot does not', () => {
  assert.equal(classifyProfitCache(entry('2026-12-21'), TODAY), 'fresh')
  assert.equal(classifyProfitCache(entry('2026-12-20'), TODAY), 'fresh')
  assert.equal(classifyProfitCache(entry('2026-12-19'), TODAY), 'stale')
  assert.equal(classifyProfitCache(entry('2026-11-13'), TODAY), 'stale')
  assert.equal(classifyProfitCache(entry('2026-08-01'), TODAY), 'expired')
  assert.equal(classifyProfitCache(null, TODAY), 'missing')
})

test('a cache with no as-of date is not treated as fresh', () => {
  assert.equal(classifyProfitCache(entry(''), TODAY), 'stale')
  const ancient = entry('')
  ancient.at = Date.parse('2025-01-01T00:00:00Z')
  assert.equal(classifyProfitCache(ancient, TODAY), 'expired')
})

test('the stale warning names the cached as-of date', () => {
  assert.equal(formatCachedAsOf('2026-11-13'), 'Nov 13, 2026')
  assert.equal(
    profitabilityStaleMessage('Could not load profitability', { bounds: { asOf: '2026-11-13' } }),
    'Could not load profitability. Showing cached data through Nov 13, 2026.'
  )
  assert.equal(
    profitabilityStaleMessage('Tempo request failed (404).', { bounds: {} }),
    'Tempo request failed (404). Showing the last profitability data that loaded.'
  )
})
