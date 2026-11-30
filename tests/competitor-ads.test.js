import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  SEED_COMPETITORS,
  TIKTOK_REASON,
  loadCompetitorAds,
  extractCreativeCopy,
  mergeAds,
  parseGoogleTransparency,
  presentSocialPlatform,
  snapshotToAd,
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
    assert.deepEqual(extractCreativeCopy(powerCreative[3][3][2]), { headline: null, description: null })
    assert.deepEqual(extractCreativeCopy('<div>Expert Level Growth Strategies</div><div>A world-class, tech-enabled growth marketing firm.</div>'), {
      headline: 'Expert Level Growth Strategies',
      description: 'A world-class, tech-enabled growth marketing firm.',
    })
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

  it('merges a stored snapshot with a live ad on platform and ad id', () => {
    const live = parseGoogleTransparency({ 1: [powerCreative] }, 'powerdigitalmarketing.com').map((row) => ({ ...row, fetchedAt: '2026-11-29T12:00:00.000Z', source: 'public' }))
    const stored = snapshotToAd({
      competitor_name: 'Power Digital',
      domain: 'powerdigitalmarketing.com',
      platform: 'google',
      ad_id: 'CR18399404815324020737',
      headline: 'Stored headline',
      body: 'Stored body',
      cta: 'Learn more',
      source: 'proxy',
      fetched_at: '2026-11-29T18:00:00.000Z',
      is_active: true,
      image_url: null,
    })
    const other = snapshotToAd({
      competitor_name: 'Power Digital',
      domain: 'powerdigitalmarketing.com',
      platform: 'tiktok',
      ad_id: 'tt-1',
      headline: 'TikTok pull',
      source: 'adspirer',
      fetched_at: '2026-11-29T18:00:00.000Z',
      is_active: true,
    })
    const merged = mergeAds(live, [stored, other])
    assert.equal(merged.length, 2)
    const google = merged.find((row) => row.platform === 'google')
    assert.equal(google.source, 'proxy')
    assert.equal(google.headline, 'Stored headline')
    assert.equal(google.copy, 'Stored body')
    assert.equal(google.creativeUrl, 'https://tpc.googlesyndication.com/archive/simgad/3661188597918775835')
    assert.equal(merged.some((row) => row.platform === 'tiktok' && row.source === 'adspirer'), true)
    assert.equal(snapshotToAd({ platform: 'meta', ad_id: 'x', source: 'made-up' }), null)
  })

  it('shows stored Meta cards without the library error', () => {
    const block = presentSocialPlatform({
      platform: 'meta',
      status: 'unavailable',
      reason: 'Meta Ad Library returned HTTP 403. The public page is source unavailable from this server.',
      ads: [{ platform: 'meta', adId: '1', source: 'proxy', fetchedAt: '2026-11-28T00:00:00.000Z' }],
      lastPull: '2026-11-28T00:00:00.000Z',
    })
    assert.equal(block.status, 'ok')
    assert.equal(block.reason, null)
    assert.equal(block.notice, null)
    assert.equal(JSON.stringify(block).includes('403'), false)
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
    assert.equal(report.platforms.meta.status, 'waiting')
    assert.equal(report.platforms.meta.reason, null)
    assert.equal(report.platforms.meta.notice, 'Meta ads load from scheduled Proxy pulls. Last pull: not yet.')
    assert.equal(JSON.stringify(report.platforms.meta).includes('403'), false)
    assert.equal(report.platforms.linkedin.notice, 'LinkedIn ads load from scheduled Proxy pulls. Last pull: not yet.')
    assert.equal(JSON.stringify(report.platforms.linkedin).includes('403'), false)
    assert.equal(report.platforms.tiktok.notice, 'TikTok ads load from Adspirer pulls')
    assert.equal(report.ads.length, 0)
  })

  it('returns stored ads when the live libraries do not answer', async () => {
    const stored = {
      id: 'google:stored-1',
      platform: 'google',
      advertiser: 'Finalsite',
      headline: 'Stored school ad',
      copy: null,
      creativeUrl: null,
      active: true,
      source: 'proxy',
      fetchedAt: '2026-11-29T22:00:27.450Z',
      adId: 'stored-1',
    }
    const report = await loadCompetitorAds({ domain: 'finalsite.com', name: 'Finalsite' }, {}, {
      fresh: true,
      snapshots: [stored],
      fetchImpl: async () => { throw new Error('offline') },
    })
    assert.equal(report.ads.length, 1)
    assert.equal(report.ads[0].headline, 'Stored school ad')
    assert.equal(report.ads[0].advertiser, 'Finalsite')
  })
})
