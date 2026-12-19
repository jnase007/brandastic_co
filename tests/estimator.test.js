import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ALL_SERVICES,
  ASSUMPTIONS,
  PHOTOSHOOTS,
  SERVICES,
  TEAM_RATES,
  blankItem,
  buildLines,
  buildProposalText,
  calculateEstimate,
  collectGuardrails,
  liveAssumptions,
  mergeLiveTeam,
  migrateEstimatorLines,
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
    assert.equal(calc.monthlyHours, 48)
    assert.equal(money(calc.price), '$8,400')
    assert.equal(pct(calc.margin), '46.2%')
    assert.equal(calc.oneTimePrice, 0)
    assert.equal(calc.multi, true)
  })

  it('splits organic social by role and keeps email / newsletter as one row', () => {
    const strategy = SERVICES.find((s) => s.id === 'organicStrategy')
    const design = SERVICES.find((s) => s.id === 'organicDesign')
    const email = SERVICES.find((s) => s.id === 'emailcamp')
    assert.equal(ALL_SERVICES.some((s) => s.id === 'organic'), false)
    assert.equal(SERVICES.filter((s) => s.category === 'Organic Social & Creative').length, 2)
    assert.deepEqual(
      { name: strategy.name, low: strategy.low, typical: strategy.typical, high: strategy.high, role: strategy.role },
      { name: 'Organic Social Strategy, Copy & Scheduling', low: 4, typical: 6, high: 10, role: 'chloe' }
    )
    assert.deepEqual(
      { name: design.name, low: design.low, typical: design.typical, high: design.high, role: design.role },
      { name: 'Organic Social Design', low: 5, typical: 8, high: 14, role: 'maxwell' }
    )
    assert.match(design.hint, /email\/newsletter design/)
    assert.deepEqual(
      { name: email.name, low: email.low, typical: email.typical, high: email.high, role: email.role },
      { name: 'Email / Newsletter', low: 3, typical: 5, high: 8, role: 'chloe' }
    )
    const lines = buildLines('growth')
    assert.equal(lines.organic, undefined)
    assert.equal(lines.organicStrategy.on, true)
    assert.equal(lines.organicStrategy.hours, '6')
    assert.equal(lines.organicStrategy.role, 'chloe')
    assert.equal(lines.organicDesign.on, true)
    assert.equal(lines.organicDesign.hours, '8')
    assert.equal(lines.organicDesign.role, 'maxwell')
    assert.equal(lines.emailcamp.on, false)
    assert.equal(lines.emailcamp.hours, '5')
    assert.equal(lines.emailcamp.role, 'chloe')
    const blank = buildLines('blank')
    assert.equal(blank.organicStrategy.hours, '6')
    assert.equal(blank.organicDesign.hours, '8')
    assert.equal(blank.emailcamp.hours, '5')
  })

  it('maps a legacy organic line onto the split strategy and design rows', () => {
    const migrated = migrateEstimatorLines({
      gads: { on: true, hours: '10', role: 'samantha' },
      organic: { on: true, hours: '12', role: 'maxwell' },
    })
    assert.equal(migrated.organic, undefined)
    assert.deepEqual(migrated.organicStrategy, { on: true, hours: '6', role: 'chloe' })
    assert.deepEqual(migrated.organicDesign, { on: true, hours: '8', role: 'maxwell' })
    const calc = calculateEstimate({
      lines: {
        gads: { on: true, hours: '10', role: 'samantha' },
        organic: { on: true, hours: '12', role: 'maxwell' },
      },
      items: [blankItem(1)],
      team: TEAM_RATES,
      assumptions: ASSUMPTIONS,
      term: 'annual',
      override: '',
      pmRole: ASSUMPTIONS.pmRole,
    })
    assert.equal(calc.active.some((s) => s.id === 'organicStrategy'), true)
    assert.equal(calc.active.some((s) => s.id === 'organicDesign'), true)
    assert.equal(calc.delivery, 24)
  })

  it('sets client calls and technical SEO to the audited monthly ranges', () => {
    const calls = SERVICES.find((s) => s.id === 'calls')
    const techseo = SERVICES.find((s) => s.id === 'techseo')
    assert.deepEqual(
      { name: calls.name, low: calls.low, typical: calls.typical, high: calls.high, role: calls.role },
      { name: 'Client calls & check-ins', low: 2, typical: 3, high: 6, role: 'aimee' }
    )
    assert.deepEqual(
      { name: techseo.name, low: techseo.low, typical: techseo.typical, high: techseo.high, role: techseo.role },
      { name: 'Technical & on-page SEO', low: 1, typical: 2, high: 4, role: 'maxwell' }
    )
    const growth = buildLines('growth')
    assert.equal(growth.calls.on, true)
    assert.equal(growth.calls.hours, '3')
    assert.equal(growth.calls.role, 'aimee')
    assert.equal(growth.techseo.on, false)
    assert.equal(growth.techseo.hours, '2')
    assert.equal(growth.techseo.role, 'maxwell')
    const enclave = buildLines('enclave')
    assert.equal(enclave.calls.on, true)
    assert.equal(enclave.calls.hours, '6')
    assert.equal(enclave.calls.role, 'aimee')
    assert.equal(enclave.techseo.on, false)
    assert.equal(enclave.techseo.hours, '2')
    assert.equal(enclave.techseo.role, 'maxwell')
    const blank = buildLines('blank')
    assert.equal(blank.calls.on, false)
    assert.equal(blank.calls.hours, '3')
    assert.equal(blank.techseo.on, false)
    assert.equal(blank.techseo.hours, '2')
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
    assert.equal(calc.overhead, 40000 * (48 / 738))
    assert.equal(JSON.stringify(ASSUMPTIONS).includes('tax'), false)
  })

  it('applies the multi-channel floor and month-to-month rate ratio', () => {
    const lines = buildLines('blank')
    lines.gads = { on: true, hours: '10', role: 'samantha' }
    lines.organicDesign = { on: true, hours: '6', role: 'maxwell' }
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
    assert.equal(text.includes('46.2%'), false)
    assert.match(text, /Organic social strategy, copy, and scheduling/)
    assert.match(text, /Organic social design/)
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
