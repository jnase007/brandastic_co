import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFileSync, existsSync } from 'node:fs'
import { isJustinOrSandy } from '../src/lib/pageAccess.js'
import { hoursEmailAllowed } from '../server/teamAccess.js'

const teammate = { email: 'maxwell.gilbert@brandastic.com' }

describe('team area access', () => {
  it('allows only Justin and Sandy', () => {
    assert.equal(isJustinOrSandy({ email: 'justin@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(isJustinOrSandy({ email: 'sandy@brandastic.com' }, { role: 'admin' }), true)
    assert.equal(isJustinOrSandy(teammate, { role: 'team' }), false)
    assert.equal(isJustinOrSandy({ email: 'chip@brandastic.com' }, { role: 'admin' }), false)
    assert.equal(hoursEmailAllowed('maxwell.gilbert@brandastic.com'), false)
    assert.equal(hoursEmailAllowed('justin@brandastic.com'), true)
    assert.equal(hoursEmailAllowed('sandy@brandastic.com'), true)
  })

  it('does not publish the org chart as a static file', () => {
    assert.equal(existsSync(new URL('../public/org-content/org-structure.html', import.meta.url)), false)
    assert.equal(existsSync(new URL('../server/orgStructureHtml.js', import.meta.url)), true)
    const html = readFileSync(new URL('../server/orgStructureHtml.js', import.meta.url), 'utf8')
    assert.match(html, /Agency Reporting Structure/)
  })
})
