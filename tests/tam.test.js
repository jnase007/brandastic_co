import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { educationRfps } from '../src/data/educationRfps.js'
import { nonEducationMarketingRfps } from '../src/data/nonEducationMarketingRfps.js'
import { mergeRfpProgress } from '../src/lib/rfpProgress.js'
import {
  buildTamModel,
  capacityOutputs,
  classifyMarketingBudget,
  classifyWordpress,
  confirmedFit,
  parseIssuedDate,
} from '../src/lib/tam.js'

const progress = [
  { rfp_id: 'longwood-lu214-27-008', status: 'submitted', date_submitted: '2026-12-11', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'tamusa-rfp-27-4013', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'uthsc-pharmacy-bid1000359', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'katy-rfp-2606ab', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: false },
  { rfp_id: 'garrison-rfp-2026-111601', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
  { rfp_id: 'dsu-27001-marketing', status: 'new', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: false, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
]

const now = new Date('2027-01-01T23:00:00.000Z')
const catalog = mergeRfpProgress([...educationRfps, ...nonEducationMarketingRfps], progress)

describe('TAM conversion model', () => {
  it('counts the live tracker without inventing wins', () => {
    const model = buildTamModel(catalog, now)
    assert.equal(model.counts.found, 56)
    assert.equal(model.counts.open, 52)
    assert.equal(model.counts.submitted, 3)
    assert.equal(model.counts.won, 0)
    assert.equal(model.counts.lost, 0)
    assert.equal(model.counts.pursued, 7)
    assert.equal(model.mix.websites, 17)
    assert.equal(model.mix.marketing, 40)
    assert.equal(model.mix.wordpressRequired, 2)
    assert.equal(model.window.issuedKnown, 4)
  })

  it('treats WordPress and confirmed agency fees as the fit bar', () => {
    const byName = Object.fromEntries(catalog.map((rfp) => [rfp.shortName, rfp]))
    assert.equal(classifyWordpress(byName['Shawnee Health']).status, 'pass')
    assert.equal(confirmedFit(byName['Shawnee Health']).fit, true)
    assert.equal(classifyWordpress(byName.Cabrillo).status, 'possible')
    assert.equal(confirmedFit(byName.Cabrillo).fit, false)
    assert.equal(classifyMarketingBudget(byName['Texas A&M–San Antonio']).status, 'pass')
    assert.equal(classifyMarketingBudget(byName['SLO County IWMA']).status, 'pass')
    assert.equal(classifyMarketingBudget(byName['Rio Hondo']).status, 'unknown')
    assert.equal(classifyMarketingBudget(byName['UT Pharmacy']).status, 'unknown')
    assert.equal(classifyMarketingBudget(byName.MTC).status, 'possible')
    assert.equal(classifyMarketingBudget(byName.Garrison).status, 'fail')
    assert.equal(modelConfirmed(catalog), 3)
  })

  it('parses issued dates only when the record states them', () => {
    const pitt = catalog.find((rfp) => rfp.shortName === 'Pitt')
    assert.equal(parseIssuedDate(pitt), '2026-12-11')
    const katy = catalog.find((rfp) => rfp.shortName === 'Katy ISD')
    assert.equal(parseIssuedDate(katy), null)
  })

  it('recalculates capacity from editable assumptions', () => {
    const out = capacityOutputs({
      bidsPerWeek: 2,
      hoursA: 20,
      teamHoursPerWeek: 40,
      winRatePct: 25,
      avgAnnualRevenue: 100000,
    })
    assert.equal(out.feasibleBidsPerWeek, 2)
    assert.equal(out.bidsPerMonth, 8.7)
    assert.equal(out.winsPerMonth, 2.17)
    assert.equal(out.annualRevenue, 2604000)
  })
})

function modelConfirmed(rows) {
  return buildTamModel(rows, now).counts.confirmedFit
}
