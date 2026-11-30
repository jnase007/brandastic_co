import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { adDateLabel, adsEmptyMessage, channelRows, competitorTimelines, filterChannelAds, isNewAd, startedRange } from '../src/lib/competitorChannelRows.js'

const platforms = [
  { id: 'meta', label: 'Meta' },
  { id: 'google', label: 'Google' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'tiktok', label: 'TikTok' },
]

const ads = [
  { id: 'g1', platform: 'google', watchId: 'power', active: true },
  { id: 'g2', platform: 'google', watchId: 'kreative', active: false },
  { id: 'm1', platform: 'meta', watchId: 'power', active: true },
]

describe('competitor channel rows', () => {
  it('builds one row per channel that has ads, in platform order', () => {
    const rows = channelRows(ads, platforms)
    assert.deepEqual(rows.map((row) => [row.id, row.ads.length]), [
      ['meta', 1],
      ['google', 2],
    ])
  })

  it('filters one competitor across every channel and drops empty channels', () => {
    const filtered = filterChannelAds(ads, { competitorId: 'kreative' })
    assert.deepEqual(channelRows(filtered, platforms).map((row) => row.id), ['google'])
    assert.equal(channelRows(filterChannelAds(ads, { activeOnly: true }), platforms).find((row) => row.id === 'google').ads.length, 1)
  })

  it('says when a competitor has no pulled ads, and when filters hide ads that exist', () => {
    assert.equal(adsEmptyMessage({ name: 'Kreative Webworks', total: 0, visible: 0 }), 'No ads pulled yet for Kreative Webworks.')
    assert.equal(adsEmptyMessage({ name: 'Markentum', total: 7, visible: 0 }), 'No ads match these filters.')
    assert.equal(adsEmptyMessage({ name: 'Finalsite', total: 2, visible: 2 }), '')
  })

  it('filters by start date and labels a first-seen fallback', () => {
    const now = new Date('2026-11-30T15:00:00Z')
    const range = startedRange('7', { now })
    const rows = [
      { id: 'new', platform: 'google', watchId: 'finalsite', watchName: 'Finalsite', active: true, startedAt: '2026-11-28' },
      { id: 'old', platform: 'google', watchId: 'finalsite', watchName: 'Finalsite', active: true, startedAt: '2026-01-02' },
      { id: 'seen', platform: 'meta', watchId: 'brandastic', watchName: 'Brandastic', active: true, startedAt: null, firstSeenAt: '2026-11-29T22:00:00.000Z' },
    ]
    const filtered = filterChannelAds(rows, { started: range })
    assert.deepEqual(filtered.map((row) => row.id), ['new', 'seen'])
    assert.equal(adDateLabel(rows[0]), 'Started 2026-11-28')
    assert.equal(adDateLabel(rows[2]), 'First seen 2026-11-29')
    assert.equal(startedRange('year', { now }).start, '2026-01-01')
    assert.deepEqual(competitorTimelines(rows).map((row) => [row.name, row.first]), [
      ['Brandastic', '2026-11-29'],
      ['Finalsite', '2026-01-02'],
    ])
    assert.equal(isNewAd(rows[2], '2026-11-20T00:00:00.000Z'), true)
    assert.equal(isNewAd(rows[2], '2026-11-30T00:00:00.000Z'), false)
  })
})
