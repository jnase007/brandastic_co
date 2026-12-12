import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { proposals } from '../src/data/proposals.js'
import { proposalHref } from '../src/lib/leads.js'

describe('proposal links', () => {
  it('lists each client once, opening the given deck', () => {
    assert.deepEqual(proposals.map((item) => item.client), [
      'Skylight Safety',
      'Luvantas',
      'Delta Sports Group',
      'Enclave Design & Build',
      'Ronald Reagan Secondary School',
      'LA Addiction Treatment',
      'Longwood University',
    ])
    assert.deepEqual(proposals.map((item) => item.href), [
      'https://www.canva.com/design/DAHdijxDF50/BWb6ZQp3U1EZrRlUffDovw/edit',
      'https://www.canva.com/d/XUJUbH4a8dcAj3l',
      'https://www.canva.com/design/DAHcm_NCG5E/Dp9mN6ASezVHXQAnpM2o0w/edit',
      'https://www.canva.com/d/vAetaZsKzjiUxHA',
      'https://www.canva.com/d/_HueoLzOE3mMFN0',
      'https://www.canva.com/d/zNBHpbghx5ILN3R',
      'https://www.canva.com/d/LVfks6kd9aPaBpH',
    ])
    assert.equal(new Set(proposals.map((item) => item.href)).size, proposals.length)
    assert.equal(JSON.stringify(proposals).includes('$'), false)
  })

  it('shows a proposal link only when the deal has an http url', () => {
    assert.equal(proposalHref(''), '')
    assert.equal(proposalHref('   '), '')
    assert.equal(proposalHref('not a link'), '')
    assert.equal(proposalHref(' https://www.canva.com/design/DAHdijxDF50/BWb6ZQp3U1EZrRlUffDovw/edit '), 'https://www.canva.com/design/DAHdijxDF50/BWb6ZQp3U1EZrRlUffDovw/edit')
  })
})
