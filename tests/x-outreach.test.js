import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isXHandle, xChannelLeadSeed, xProfileUrl } from '../src/lib/xOutreach.js'
import { LEAD_SOURCES } from '../src/lib/leads.js'

describe('X channel leads', () => {
  it('lists X as a lead source', () => {
    assert.ok(LEAD_SOURCES.includes('X'))
  })

  it('seeds six unique X leads with short notes and profile handles', () => {
    const rows = xChannelLeadSeed()
    assert.equal(rows.length, 6)
    assert.equal(new Set(rows.map((row) => row.import_key)).size, 6)
    assert.ok(rows.every((row) => row.source === 'X'))
    assert.ok(rows.every((row) => row.notes.length <= 80))
    assert.ok(rows.every((row) => isXHandle(row.email)))
    assert.equal(rows.find((row) => row.name === 'Noah Cook').notes, 'Replied publicly on X 12/31.')
    assert.equal(rows.find((row) => row.name === 'Dustin').notes, 'DM blocked 12/31; no more outreach.')
    assert.equal(rows.find((row) => row.name === 'Tyler Harrington').company, 'Koala Coolin (residential and commercial HVAC)')
    assert.equal(xProfileUrl('@noahtrcook'), 'https://x.com/noahtrcook')
  })
})
