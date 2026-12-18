import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { educationRfps } from '../src/data/educationRfps.js'
import {
  SIGN_OFF_STEPS,
  applyStepToggle,
  defaultRfpProgress,
  mergeRfpProgress,
  progressFromRow,
  progressToRow,
  signoffCount,
  statusFromDb,
  statusToDb,
} from '../src/lib/rfpProgress.js'
import { dueMonthMeta, formatRfpDateLong, summarizeRfps } from '../src/lib/rfps.js'

describe('education RFP progress', () => {
  it('maps status labels to and from the database values', () => {
    const pairs = [
      ['New', 'new'],
      ['In progress', 'in_progress'],
      ['Reviewing', 'reviewing'],
      ['Submitted', 'submitted'],
      ['Won', 'won'],
      ['Lost', 'lost'],
      ['Pass', 'passed'],
    ]
    for (const [label, value] of pairs) {
      assert.equal(statusToDb(label), value)
      assert.equal(statusFromDb(value), label)
    }
    assert.equal(statusFromDb('nope', 'New'), 'New')
    assert.equal(statusToDb('nope'), 'new')
  })

  it('merges saved rows over static defaults and leaves everyone else alone', () => {
    const merged = mergeRfpProgress(educationRfps, [
      {
        rfp_id: 'tamusa-rfp-27-4013',
        status: 'reviewing',
        date_submitted: '2026-12-17',
        step1_aimee_download: true,
        step2_melissa_setup: true,
        step3_erin_review_coi: false,
      },
      { rfp_id: 'not-a-real-rfp', status: 'won' },
    ])
    const tamusa = merged.find((rfp) => rfp.id === 'tamusa-rfp-27-4013')
    const longwood = merged.find((rfp) => rfp.id === 'longwood-lu214-27-008')
    assert.equal(tamusa.status, 'Reviewing')
    assert.equal(tamusa.dateSubmitted, '2026-12-17')
    assert.equal(tamusa.signoff.step1_aimee_download, true)
    assert.equal(tamusa.signoff.step2_melissa_setup, true)
    assert.equal(tamusa.signoff.step6_justin_submit, false)
    assert.equal(signoffCount(tamusa.signoff), 2)
    assert.equal(longwood.status, 'In progress')
    assert.equal(longwood.dateSubmitted, null)
    assert.equal(signoffCount(longwood.signoff), 0)
    assert.equal(merged.length, educationRfps.length)

    const summary = summarizeRfps(merged, new Date('2026-12-17T18:00:00.000Z'))
    assert.equal(summary.inProgress.some((rfp) => rfp.id === 'tamusa-rfp-27-4013'), false)
    assert.equal(summary.open.some((rfp) => rfp.id === 'tamusa-rfp-27-4013' && rfp.status === 'Reviewing'), true)
  })

  it('checks step 6 into Submitted and keeps an existing submitted date', () => {
    const base = defaultRfpProgress({ status: 'New' })
    const submitted = applyStepToggle(base, 'step6_justin_submit', '2026-12-17')
    assert.equal(submitted.step6_justin_submit, true)
    assert.equal(submitted.status, 'Submitted')
    assert.equal(submitted.dateSubmitted, '2026-12-17')

    const kept = applyStepToggle(
      { ...base, dateSubmitted: '2026-12-01', status: 'In progress' },
      'step6_justin_submit',
      '2026-12-17',
    )
    assert.equal(kept.dateSubmitted, '2026-12-01')
    assert.equal(kept.status, 'Submitted')

    const unchecked = applyStepToggle(submitted, 'step6_justin_submit', '2026-12-18')
    assert.equal(unchecked.step6_justin_submit, false)
    assert.equal(unchecked.status, 'Submitted')
    assert.equal(unchecked.dateSubmitted, '2026-12-17')
  })

  it('labels step 1 as Melissa and still reads and writes the original column', () => {
    const step = SIGN_OFF_STEPS.find((item) => item.number === 1)
    assert.equal(step.owner, 'Melissa')
    assert.equal(step.task, 'Download RFP & Files')
    assert.equal(step.key, 'step1_aimee_download')

    const progress = progressFromRow({
      status: 'in_progress',
      step1_aimee_download: true,
    }, 'New')
    assert.equal(progress.step1_aimee_download, true)
    assert.equal(signoffCount(progress), 1)

    const row = progressToRow('tamusa-rfp-27-4013', progress, null, new Date('2026-12-17T15:04:00.000Z'))
    assert.equal(row.step1_aimee_download, true)
    assert.equal(row.step1_melissa_download, undefined)
  })

  it('builds an upsert row keyed by rfp id', () => {
    const progress = progressFromRow({
      status: 'in_progress',
      date_submitted: '2026-12-02T00:00:00+00:00',
      step4_justin_sign_prep: true,
    }, 'New')
    const row = progressToRow('katy-rfp-2606ab', progress, null, new Date('2026-12-17T15:04:00.000Z'))
    assert.equal(row.rfp_id, 'katy-rfp-2606ab')
    assert.equal(row.status, 'in_progress')
    assert.equal(row.date_submitted, '2026-12-02')
    assert.equal(row.step4_justin_sign_prep, true)
    assert.equal(row.step1_aimee_download, false)
    assert.equal(row.updated_by, null)
    assert.equal(row.updated_at, '2026-12-17T15:04:00.000Z')
  })

  it('colors due dates by month and writes the full date', () => {
    assert.equal(formatRfpDateLong('2027-01-11'), 'January 11, 2027')
    assert.equal(formatRfpDateLong('2026-12-22'), 'December 22, 2026')
    assert.deepEqual(
      ['2026-12-22', '2027-01-11', '2027-02-19', '2027-03-04', '2027-04-01', '2027-11-30'].map((iso) => dueMonthMeta(iso).tone),
      ['rose', 'sky', 'teal', 'amber', 'violet', 'violet'],
    )
    assert.equal(dueMonthMeta('2027-02-19').name, 'February')
  })
})