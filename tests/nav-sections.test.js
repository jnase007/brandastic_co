import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  NAV_SECTION_ORDER,
  NAV_SECTIONS,
  getNavSection,
  sectionForPath,
} from '../src/lib/navSections.js'

describe('nav section accents', () => {
  it('defines one distinct color per section', () => {
    const colors = NAV_SECTION_ORDER.map((key) => NAV_SECTIONS[key].color)
    assert.equal(new Set(colors).size, NAV_SECTION_ORDER.length)
    for (const key of NAV_SECTION_ORDER) {
      assert.equal(getNavSection(key).key, key)
      assert.match(NAV_SECTIONS[key].color, /^#[0-9A-F]{6}$/i)
      assert.match(NAV_SECTIONS[key].colorDark, /^#[0-9A-F]{6}$/i)
    }
  })

  it('maps current and nested section pages, including new strategy and team paths', () => {
    assert.equal(sectionForPath('/score-card'), 'Sales')
    assert.equal(sectionForPath('/leads'), 'Sales')
    assert.equal(sectionForPath('/deals/reporting'), 'Sales')
    assert.equal(sectionForPath('/profitability'), 'Delivery')
    assert.equal(sectionForPath('/profitability/websites'), 'Delivery')
    assert.equal(sectionForPath('/profitability/team'), 'Team')
    assert.equal(sectionForPath('/feature-list'), 'Ops')
    assert.equal(sectionForPath('/strategy/education-ads'), 'Company')
    assert.equal(sectionForPath('/strategy/direct-mail-schools'), 'Company')
    assert.equal(sectionForPath('/company/2027-goals'), 'Company')
    assert.equal(sectionForPath('/education/v1-overview'), 'Education')
    assert.equal(sectionForPath('/education/agency-academy-course'), 'Education')
    assert.equal(sectionForPath('/billing/subscriptions'), 'Team')
    assert.equal(sectionForPath('/workflows'), 'Team')
    assert.equal(sectionForPath('/team/workflows'), 'Team')
    assert.equal(sectionForPath('/dashboard'), null)
    assert.equal(sectionForPath('/team'), null)
  })
})
