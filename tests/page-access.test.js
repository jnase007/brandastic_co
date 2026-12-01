import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canViewCompanyFinancials, hasAreaAccess, isJustinOrSandy } from '../src/lib/pageAccess.js'

const maxwell = { email: 'maxwell.gilbert@brandastic.com' }
const teammate = { email: 'stacy@brandastic.com' }

describe('leads and financials access', () => {
  it('lets every team member open leads, including Maxwell', () => {
    assert.equal(hasAreaAccess(maxwell, { role: 'team', email: maxwell.email }, 'score_card'), true)
    assert.equal(hasAreaAccess(teammate, { role: 'team', email: teammate.email }, 'score_card'), true)
    assert.equal(hasAreaAccess({ email: 'guest@example.com' }, { role: 'client' }, 'score_card'), false)
  })

  it('opens marketing retainers to the team and keeps the Team section to Justin and Sandy', () => {
    assert.equal(hasAreaAccess(maxwell, { role: 'team', email: maxwell.email }, 'profitability'), true)
    assert.equal(hasAreaAccess(teammate, { role: 'team', email: teammate.email }, 'profitability'), true)
    assert.equal(hasAreaAccess(maxwell, { role: 'team' }, 'people'), false)
    assert.equal(hasAreaAccess({ email: 'other.admin@brandastic.com' }, { role: 'admin' }, 'people'), false)
    assert.equal(isJustinOrSandy({ email: 'justin@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(isJustinOrSandy({ email: 'sandy@brandastic.com' }, { role: 'team' }), true)
    assert.equal(isJustinOrSandy(maxwell, { role: 'team' }), false)
    assert.equal(isJustinOrSandy({ email: 'other.admin@brandastic.com' }, { role: 'admin' }), false)
  })

  it('keeps company financials to Justin and Sandy only', () => {
    assert.equal(canViewCompanyFinancials(maxwell, { role: 'team' }), false)
    assert.equal(canViewCompanyFinancials(teammate, { role: 'team' }), false)
    assert.equal(canViewCompanyFinancials({ email: 'justin@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(canViewCompanyFinancials({ email: 'sandy@brandastic.com' }, { role: 'team' }), true)
    assert.equal(canViewCompanyFinancials({ email: 'other.admin@brandastic.com' }, { role: 'admin' }), false)
  })
})
