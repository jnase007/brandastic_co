import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { competitorAdEmailEnabled, maybeSendNewAdDigest, storeCompetitorSnapshots } from '../server/competitorAdAlerts.js'

function fakeClient(existing = []) {
  const writes = []
  return {
    writes,
    from() {
      return {
        select() {
          return Promise.resolve({ data: existing, error: null })
        },
        upsert(payload) {
          writes.push(payload)
          return Promise.resolve({ error: null })
        },
      }
    },
  }
}

describe('competitor ad alerts', () => {
  it('leaves the email hook disabled unless the env flag is true', async () => {
    assert.equal(competitorAdEmailEnabled({}), false)
    let called = false
    const result = await maybeSendNewAdDigest({}, [{ platform: 'google', ad_id: '1', competitor_name: 'Finalsite' }], {
      fetchImpl: async () => { called = true; return { ok: true } },
    })
    assert.deepEqual(result, { sent: false, reason: 'disabled' })
    assert.equal(called, false)
  })

  it('does not email when a store finds new ads and the flag is off', async () => {
    const client = fakeClient([{ platform: 'google', ad_id: 'old' }])
    let called = false
    const result = await storeCompetitorSnapshots(client, [
      { platform: 'google', ad_id: 'old', competitor_name: 'Finalsite', source: 'proxy' },
      { platform: 'meta', ad_id: 'new', competitor_name: 'Finalsite', source: 'proxy', first_seen_at: 'should-not-overwrite' },
    ], { COMPETITOR_AD_EMAIL_ALERTS: 'false', RESEND_API_KEY: 'test' }, {
      fetchImpl: async () => { called = true; return { ok: true } },
    })
    assert.equal(result.inserted.length, 1)
    assert.equal(result.inserted[0].ad_id, 'new')
    assert.equal(result.email.reason, 'disabled')
    assert.equal(called, false)
    assert.equal(client.writes[0].some((row) => row.first_seen_at), false)
  })
})
