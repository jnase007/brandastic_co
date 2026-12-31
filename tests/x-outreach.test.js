import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { xLeadsToChannelRows, xOutreachCounts, xPostUrl, xProfileUrl } from '../src/lib/xOutreach.js'

const data = JSON.parse(readFileSync(new URL('../src/data/xOutreachLeads.json', import.meta.url), 'utf8'))

describe('X outreach channel experiment', () => {
  it('seeds six found leads, three contacted, and no replies or meetings', () => {
    const counts = xOutreachCounts(data.leads)
    assert.equal(counts.found, 6)
    assert.equal(counts.contacted, 3)
    assert.equal(counts.replies, 0)
    assert.equal(counts.meetings, 0)
  })

  it('marks Noah Cook and Dustin as contacted on Dec 31 with dated notes', () => {
    const noah = data.leads.find((lead) => lead.handle === '@noahtrcook')
    const dustin = data.leads.find((lead) => lead.handle === '@CoinCommoner')
    assert.equal(noah.pipelineStage, 'Contacted')
    assert.equal(noah.outreachDate, '2026-12-31')
    assert.match(noah.activity[0].note, /Public reply on X/i)
    assert.equal(dustin.pipelineStage, 'Contacted')
    assert.equal(dustin.outreachStatus, 'Contacted')
    assert.equal(dustin.outreachDate, '2026-12-31')
    assert.equal(dustin.activity[0].note, 'DM attempted Dec 31, blocked by his X settings; no further outreach for now.')
    assert.doesNotMatch(JSON.stringify(dustin), /public reply drafted/i)
  })

  it('adds Tyler Harrington as contacted on Dec 31 with the public reply note', () => {
    const tyler = data.leads.find((lead) => lead.handle === '@TyDHarrington')
    assert.equal(tyler.name, 'Tyler Harrington')
    assert.equal(tyler.business, 'Koala Coolin (residential and commercial HVAC)')
    assert.equal(tyler.location, 'Fort Lauderdale / Oakland Park, FL')
    assert.equal(tyler.postUrl, 'https://x.com/TyDHarrington/status/2138470237901082840')
    assert.equal(tyler.postDate, '2026-12-30')
    assert.equal(tyler.fitScore, 2)
    assert.equal(tyler.pipelineStage, 'Contacted')
    assert.equal(tyler.outreachStatus, 'Contacted')
    assert.equal(tyler.outreachDate, '2026-12-31')
    assert.match(tyler.activity[0].note, /Justin replied publicly on X/)
    assert.match(tyler.activity[0].note, /https:\/\/x.com\/justinnassie\/status\/2138784473936216483/)
    assert.match(tyler.activity[0].note, /Koala Coolin marketing plan doc is prepared/)
  })

  it('leaves unknown post links blank and keeps later pipeline stages countable', () => {
    const russell = data.leads.find((lead) => lead.handle === '@RussellKirkDDS')
    const jacob = data.leads.find((lead) => lead.handle === '@midoperation')
    assert.equal(russell.postUrl, '')
    assert.equal(jacob.postUrl, '')
    assert.equal(xPostUrl(''), '')
    assert.equal(xProfileUrl('@noahtrcook'), 'https://x.com/noahtrcook')

    const later = xOutreachCounts([
      { pipelineStage: 'Won' },
      { pipelineStage: 'Call booked' },
      { pipelineStage: 'Replied' },
    ])
    assert.deepEqual(later, { found: 3, contacted: 3, replies: 3, meetings: 2 })
  })

  it('maps the six X leads onto the existing channel table fields', () => {
    const rows = xLeadsToChannelRows(data)
    assert.equal(rows.length, 6)
    assert.ok(rows.every((row) => row.source === 'X'))
    assert.equal(rows.find((row) => row.name === 'Tyler Harrington').company, 'Koala Coolin (residential and commercial HVAC)')
    assert.match(rows.find((row) => row.name === 'Noah Cook').notes, /@noahtrcook/)
  })
})
