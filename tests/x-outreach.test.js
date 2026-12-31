import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { xOutreachCounts, xPostUrl, xProfileUrl } from '../src/lib/xOutreach.js'

const data = JSON.parse(readFileSync(new URL('../src/data/xOutreachLeads.json', import.meta.url), 'utf8'))

describe('X outreach channel experiment', () => {
  it('seeds five found leads, two contacted, and no replies or meetings', () => {
    const counts = xOutreachCounts(data.leads)
    assert.equal(counts.found, 5)
    assert.equal(counts.contacted, 2)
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
})
