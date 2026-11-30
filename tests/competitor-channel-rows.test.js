import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { adsEmptyMessage, channelRows, filterChannelAds } from '../src/lib/competitorChannelRows.js'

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
})
