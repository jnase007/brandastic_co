import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canViewCompanyFinancials, hasAreaAccess } from '../src/lib/pageAccess.js'

const maxwell = { email: 'maxwell.gilbert@brandastic.com' }
const teammate = { email: 'stacy@brandastic.com' }

describe('leads and financials access', () => {
  it('lets every team member open leads, including Maxwell', () => {
    assert.equal(hasAreaAccess(maxwell, { role: 'team', email: maxwell.email }, 'score_card'), true)
    assert.equal(hasAreaAccess(teammate, { role: 'team', email: teammate.email }, 'score_card'), true)
    assert.equal(hasAreaAccess({ email: 'guest@example.com' }, { role: 'client' }, 'score_card'), false)
  })

  it('keeps company financials to Justin, Sandy, Maxwell, and admins', () => {
    assert.equal(canViewCompanyFinancials(maxwell, { role: 'team' }), true)
    assert.equal(canViewCompanyFinancials({ email: 'justin@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(canViewCompanyFinancials({ email: 'sandy@brandastic.com' }, { role: 'team' }), true)
    assert.equal(canViewCompanyFinancials(teammate, { role: 'team' }), false)
    assert.equal(canViewCompanyFinancials({ email: 'guest@example.com' }, { role: 'admin' }), true)
  })
})
