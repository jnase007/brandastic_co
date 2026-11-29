import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  SEED_COMPETITORS,
  TIKTOK_REASON,
  loadCompetitorAds,
  parseGoogleTransparency,
  tiktokUnavailable,
} from '../server/competitorAds.js'

const powerCreative = {
  1: 'AR12428227911020969985',
  2: 'CR18399404815324020737',
  3: { 3: { 2: '<img src="https://tpc.googlesyndication.com/archive/simgad/3661188597918775835" height="237" width="348">' }, 5: true },
  4: 1,
  6: { 1: '1776693974', 2: 349973000 },
  7: { 1: '1795983003', 2: 490323000 },
  12: 'Power Digital Marketing, Inc',
  14: 'powerdigitalmarketing.com',
}

describe('competitor ads', () => {
  it('seeds Power Digital and Kreative Webworks with the confirmed domains', () => {
    assert.deepEqual(SEED_COMPETITORS.map((row) => [row.name, row.domain, row.tag]), [
      ['Power Digital', 'powerdigitalmarketing.com', 'Digital marketing'],
      ['Kreative Webworks', 'kreativewebworks.com', 'Schools'],
    ])
  })

  it('reads a real Google Transparency creative and does not invent copy', () => {
    const ads = parseGoogleTransparency({ 1: [powerCreative] }, 'powerdigitalmarketing.com')
    assert.equal(ads.length, 1)
    assert.equal(ads[0].platform, 'google')
    assert.equal(ads[0].advertiser, 'Power Digital Marketing, Inc')
    assert.equal(ads[0].copy, null)
    assert.equal(ads[0].creativeUrl, 'https://tpc.googlesyndication.com/archive/simgad/3661188597918775835')
    assert.equal(ads[0].startedAt, '2026-04-20')
    assert.match(ads[0].libraryUrl, /adstransparency\.google\.com\/advertiser\/AR12428227911020969985\/creative\/CR18399404815324020737/)
    assert.equal(parseGoogleTransparency({}, 'kreativewebworks.com').length, 0)
  })

  it('labels TikTok as not connected and does not fill ads', () => {
    const block = tiktokUnavailable()
    assert.equal(block.status, 'not_connected')
    assert.equal(block.reason, TIKTOK_REASON)
    assert.deepEqual(block.ads, [])
  })

  it('does not call ScrapeCreators when no key is set', async () => {
    const calls = []
    const report = await loadCompetitorAds({ domain: 'example.com', name: 'Example' }, {}, {
      fetchImpl: async (url) => {
        calls.push(String(url))
        if (String(url).includes('scrapecreators')) throw new Error('should not call')
        if (String(url).includes('adstransparency')) return { ok: true, json: async () => ({}), text: async () => '{}' }
        return { ok: false, status: 403, text: async () => 'blocked' }
      },
      fresh: true,
    })
    assert.equal(calls.some((url) => url.includes('scrapecreators')), false)
    assert.equal(report.platforms.google.status, 'empty')
    assert.equal(report.platforms.meta.status, 'unavailable')
    assert.equal(report.platforms.tiktok.status, 'not_connected')
    assert.equal(report.ads.length, 0)
  })
})
