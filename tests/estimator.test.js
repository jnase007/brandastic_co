import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ASSUMPTIONS,
  PHOTOSHOOTS,
  TEAM_RATES,
  blankItem,
  buildLines,
  buildProposalText,
  calculateEstimate,
  collectGuardrails,
  liveAssumptions,
  mergeLiveTeam,
  money,
  pct,
} from '../src/lib/estimator.js'

function growthCalc(overrides = {}) {
  return calculateEstimate({
    lines: buildLines('growth'),
    items: [blankItem(1)],
    team: TEAM_RATES,
    assumptions: ASSUMPTIONS,
    term: 'annual',
    override: '',
    pmRole: ASSUMPTIONS.pmRole,
    ...overrides,
  })
}

describe('pricing estimator', () => {
  it('loads the Growth Multi-Channel preset at the approved default numbers', () => {
    const calc = growthCalc()
    assert.equal(calc.monthlyHours, 49.2)
    assert.equal(money(calc.price), '$8,610')
    assert.equal(pct(calc.margin), '45.4%')
    assert.equal(calc.oneTimePrice, 0)
    assert.equal(calc.multi, true)
  })

  it('keeps photoshoots off by default and assigned to Maxwell', () => {
    const lines = buildLines('growth')
    assert.equal(lines.photoshoots.on, false)
    assert.equal(lines.photoshoots.hours, '8')
    assert.equal(lines.photoshoots.role, 'maxwell')
    assert.equal(PHOTOSHOOTS.role, 'maxwell')
    const blank = buildLines('blank')
    assert.equal(Object.values(blank).every((line) => line.on === false), true)
  })

  it('allocates overhead as monthly overhead times hours over the client-hours base', () => {
    const calc = growthCalc()
    assert.equal(calc.overhead, 40000 * (49.2 / 738))
    assert.equal(JSON.stringify(ASSUMPTIONS).includes('tax'), false)
  })

  it('applies the multi-channel floor and month-to-month rate ratio', () => {
    const lines = buildLines('blank')
    lines.gads = { on: true, hours: '10', role: 'samantha' }
    lines.organic = { on: true, hours: '6', role: 'maxwell' }
    const calc = calculateEstimate({
      lines,
      items: [blankItem(1)],
      team: TEAM_RATES,
      assumptions: ASSUMPTIONS,
      term: 'annual',
      override: '',
      pmRole: ASSUMPTIONS.pmRole,
    })
    assert.equal(calc.multi, true)
    assert.equal(calc.price, 7500)
    assert.equal(calc.mtmPrice, 7500 * (200 / 175))
  })

  it('counts a blank custom quantity as 1 and keeps proposal copy client-ready', () => {
    const items = [{ id: 1, name: 'Discovery workshop', hours: '4', qty: '', role: 'unassigned' }]
    const calc = growthCalc({ items })
    assert.equal(calc.oneTimeHours, 4.8)
    const text = buildProposalText({ client: 'Acme', calc, items })
    assert.match(text, /Marketing Proposal for Acme/)
    assert.match(text, /Discovery workshop/)
    assert.equal(text.includes('45.4%'), false)
    assert.equal(text.includes('$175'), false)
    assert.equal(collectGuardrails(buildLines('growth')).length, 0)
  })

  it('falls back to prototype defaults when live people or hours are missing', () => {
    assert.deepEqual(mergeLiveTeam(null).map((p) => p.id), TEAM_RATES.map((p) => p.id))
    const live = mergeLiveTeam([{ name: 'Aimee McAfee', hourly: 41, worker_type: 'employee' }])
    assert.equal(live.find((p) => p.id === 'aimee').rate, 41)
    assert.equal(live.some((p) => p.id === 'maxwell'), true)
    assert.equal(liveAssumptions(ASSUMPTIONS, {}).monthlyOverhead, 40000)
    assert.equal(liveAssumptions(ASSUMPTIONS, { hoursBase: 0 }).hoursBase, 738)
    assert.equal(liveAssumptions(ASSUMPTIONS, { monthlyOverhead: 41000, hoursBase: 800 }).hoursBase, 800)
  })
})
