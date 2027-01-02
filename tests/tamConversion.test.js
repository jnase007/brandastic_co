import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { educationRfps } from '../src/data/educationRfps.js'
import { nonEducationMarketingRfps } from '../src/data/nonEducationMarketingRfps.js'
import {
  TRACKED_RFPS,
  buildConversionModel,
  classifyFit,
  mergeTrackedRfps,
  scoreRfp,
} from '../src/lib/tamConversion.js'

const now = new Date('2027-01-01T23:56:00.000Z')
const progressRows = [
  { rfp_id: 'katy-rfp-2606ab', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: false },
  { rfp_id: 'uthsc-pharmacy-bid1000359', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'longwood-lu214-27-008', status: 'submitted', date_submitted: '2026-12-11', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'tamusa-rfp-27-4013', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'garrison-rfp-2026-111601', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
  { rfp_id: 'dsu-27001-marketing', status: 'new', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: false, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
]

describe('TAM conversion model', () => {
  it('counts the same catalog as the RFP tracker', () => {
    assert.equal(educationRfps.length, 39)
    assert.equal(nonEducationMarketingRfps.length, 17)
    assert.equal(TRACKED_RFPS.length, 56)
  })

  it('treats WordPress and open CMS website RFPs as platform fits', () => {
    const pitt = educationRfps.find((rfp) => rfp.id === 'pitt-fy2027-30834-svc')
    const cabrillo = educationRfps.find((rfp) => rfp.id === 'cabrillo-rfp-27-01')
    const eos = educationRfps.find((rfp) => rfp.id === 'eos-website-rfq')
    assert.equal(classifyFit(pitt).wordpress, 'wordpress')
    assert.equal(classifyFit(cabrillo).fit, 'yes')
    assert.equal(classifyFit(eos).fit, 'unknown')
  })

  it('uses the $100K agency-fee bar on marketing RFPs', () => {
    const slo = nonEducationMarketingRfps.find((rfp) => rfp.id === 'slo-iwma-advertising-outreach')
    const puyallup = nonEducationMarketingRfps.find((rfp) => rfp.id === 'puyallup-destination-marketing')
    const garrison = educationRfps.find((rfp) => rfp.id === 'garrison-rfp-2026-111601')
    assert.equal(classifyFit(slo).fit, 'yes')
    assert.equal(classifyFit(puyallup).fit, 'no')
    assert.equal(classifyFit(garrison).fit, 'no')
  })

  it('builds funnel counts from catalog plus Supabase progress', () => {
    const model = buildConversionModel(mergeTrackedRfps(progressRows), now)
    assert.equal(model.found, 56)
    assert.equal(model.submitted, 3)
    assert.equal(model.won, 0)
    assert.equal(model.lost, 0)
    assert.equal(model.go, 7)
    assert.ok(model.fitYes > 0)
    assert.ok(model.missed >= 1)
    assert.equal(model.stages[0].count, 56)
    assert.equal(model.biggestLeak.id, 'go')
  })

  it('scores an open WordPress website RFP above a pass', () => {
    const shawnee = educationRfps.find((rfp) => rfp.id === 'shawnee-health-website-redesign')
    const scored = scoreRfp(shawnee, now)
    assert.ok(scored.score >= 55)
    assert.notEqual(scored.band, 'C')
  })
})
