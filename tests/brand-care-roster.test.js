import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  applyPatch,
  ASSIGNEE_PILL_PALETTE,
  assigneePill,
  assigneePills,
  blankRosterRow,
  brandCareApiForPage,
  createSupabaseRosterApi,
  insertRowAt,
  isSupabaseConfigured,
  moveRow,
  NEUTRAL_ASSIGNEE_PILL,
  renewalTone,
  rollbackPatch,
  rowFromDb,
  seedRosterRows,
  sortOrderForNewClient,
  uiPatchToDb,
} from '../src/lib/brandCareRoster.js'

const CALOPS_ID = '11111111-1111-4111-8111-111111111111'
const FRIAR_ID = '22222222-2222-4222-8222-222222222222'

function dbRow(overrides = {}) {
  return {
    id: CALOPS_ID,
    sort_order: 4,
    client: 'CalOps',
    services: 'SEO',
    hours: '10',
    marketing_manager: 'Stacy',
    account_specialist: 'Aimee',
    coordinator: 'Chloe',
    paid_media: 'Samantha',
    seo: 'CJ',
    design: 'Megan',
    monday: 'Kickoff',
    jira: '10445',
    allocated: '120',
    rate: '$150',
    renewal: '6/10/2027',
    updated_by: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
    ...overrides,
  }
}

function createFakeClient(responder) {
  const calls = []
  return {
    calls,
    from(table) {
      const op = { table, steps: [] }
      calls.push(op)
      const builder = {
        select(columns) {
          op.steps.push(['select', columns])
          return builder
        },
        order(column, options) {
          op.steps.push(['order', column, options])
          return builder
        },
        insert(payload) {
          op.op = 'insert'
          op.payload = payload
          return builder
        },
        update(payload) {
          op.op = 'update'
          op.payload = payload
          return builder
        },
        delete() {
          op.op = 'delete'
          return builder
        },
        eq(column, value) {
          op.eq = [column, value]
          return builder
        },
        single() {
          op.steps.push(['single'])
          return Promise.resolve(responder(op))
        },
        then(resolve, reject) {
          return Promise.resolve(responder(op)).then(resolve, reject)
        },
      }
      return builder
    },
  }
}

describe('brand care roster mapping', () => {
  it('maps database columns onto the camelCase row the table edits', () => {
    assert.deepEqual(rowFromDb(dbRow()), {
      id: CALOPS_ID,
      sortOrder: 4,
      client: 'CalOps',
      services: 'SEO',
      hours: '10',
      marketingManager: 'Stacy',
      accountSpecialist: 'Aimee',
      coordinator: 'Chloe',
      paidMedia: 'Samantha',
      seo: 'CJ',
      design: 'Megan',
      monday: 'Kickoff',
      jira: '10445',
      allocated: '120',
      rate: '$150',
      renewal: '6/10/2027',
    })
  })

  it('gives each person one soft pill color and leaves None neutral', () => {
    const roster = ['Maxwell', 'Chloe', 'Megan', 'Samantha', 'CJ', 'Aimee', 'Stacy', 'Jonathan', 'Sara']
    const tones = roster.map((name) => assigneePill(name).tone)
    assert.equal(new Set(tones).size, roster.length)
    for (const tone of tones) {
      assert.ok(ASSIGNEE_PILL_PALETTE.some((swatch) => swatch.tone === tone))
    }

    const stacy = assigneePill('Stacy')
    assert.equal(assigneePill(' stacy ').tone, stacy.tone)
    assert.equal(assigneePill('STACY').className, stacy.className)
    assert.match(stacy.className, /^border-[a-z]+-200 bg-[a-z]+-50 text-[a-z]+-900$/)

    const added = assigneePill('Priya Nunez')
    assert.equal(assigneePill('priya nunez').tone, added.tone)
    assert.notEqual(added.tone, 'neutral')
    assert.equal(assigneePill('Priya Nunez').className, added.className)

    for (const blank of ['', 'None', ' none ', 'N/A', 'n/a', 'n / a', '—', 'TBD']) {
      assert.equal(assigneePill(blank).tone, 'neutral')
      assert.equal(assigneePill(blank).className, NEUTRAL_ASSIGNEE_PILL.className)
    }

    assert.deepEqual(assigneePills(''), [])
    assert.deepEqual(assigneePills('N/A'), [{ label: 'N/A', ...NEUTRAL_ASSIGNEE_PILL }])
    assert.deepEqual(assigneePills('Megan/Sara').map((pill) => pill.tone), [
      assigneePill('Megan').tone,
      assigneePill('Sara').tone,
    ])
    assert.deepEqual(assigneePills('Megan / Sara').map((pill) => pill.label), ['Megan', 'Sara'])
    assert.equal(assigneePills('Maxwell?')[0].label, 'Maxwell?')
    assert.equal(assigneePills('Maxwell?')[0].tone, assigneePill('Maxwell').tone)
    assert.deepEqual(
      assigneePills('Jonathan / Samantha').map((pill) => pill.tone),
      assigneePills('Samantha / Jonathan').map((pill) => pill.tone).reverse(),
    )

    const seen = new Map()
    for (const row of seedRosterRows()) {
      for (const key of ['marketingManager', 'accountSpecialist', 'coordinator', 'paidMedia', 'seo', 'design']) {
        for (const pill of assigneePills(row[key])) {
          const previous = seen.get(pill.label.toLowerCase())
          if (previous) assert.equal(pill.tone, previous)
          else seen.set(pill.label.toLowerCase(), pill.tone)
        }
      }
    }
    assert.ok(seen.get('aimee'))
    assert.ok(seen.get('chloe'))
    assert.equal(seen.get('n/a'), 'neutral')
  })

  it('flags past-due renewals and dates inside 60 days, and leaves MTM alone', () => {
    const today = new Date(2026, 11, 17)
    assert.equal(renewalTone('MTM', today), 'neutral')
    assert.equal(renewalTone('mtm', today), 'neutral')
    assert.equal(renewalTone('4/1/2027', today), 'neutral')
    assert.equal(renewalTone('2/16/2027', today), 'neutral')
    assert.equal(renewalTone('2/15/2027', today), 'soon')
    assert.equal(renewalTone('2/1/2027', today), 'soon')
    assert.equal(renewalTone('12/17/2026', today), 'soon')
    assert.equal(renewalTone('12/3/2026', today), 'past')
    assert.equal(renewalTone('11/4/2026', today), 'past')
    assert.equal(renewalTone('', today), 'neutral')
    assert.equal(renewalTone('next quarter', today), 'neutral')
  })

  it('maps an edited cell back to snake_case without dropping a negative sort order', () => {
    assert.deepEqual(uiPatchToDb({
      marketingManager: 'Maxwell',
      monday: 'New note',
      jira: '10445',
      allocated: '120',
      rate: '$150',
      renewal: 'MTM',
    }), {
      marketing_manager: 'Maxwell',
      monday: 'New note',
      jira: '10445',
      allocated: '120',
      rate: '$150',
      renewal: 'MTM',
    })
    assert.deepEqual(uiPatchToDb(blankRosterRow(-1)), {
      sort_order: -1,
      client: '',
      services: '',
      hours: '',
      marketing_manager: '',
      account_specialist: '',
      coordinator: '',
      paid_media: '',
      seo: '',
      design: '',
      monday: '',
      jira: '',
      allocated: '',
      rate: '',
      renewal: '',
    })
  })

  it('puts a new client one slot above the current top row', () => {
    assert.equal(sortOrderForNewClient([]), 0)
    assert.equal(sortOrderForNewClient([{ sortOrder: 0 }, { sortOrder: 3 }, { sortOrder: -2 }]), -3)
  })

  it('reindexes a drag into 0, 1, 2 and can put a removed row back', () => {
    const rows = [
      { id: 'a', client: 'A', sortOrder: 5 },
      { id: 'b', client: 'B', sortOrder: 9 },
      { id: 'c', client: 'C', sortOrder: 11 },
    ]
    assert.deepEqual(moveRow(rows, 2, 0).map((row) => [row.id, row.sortOrder]), [
      ['c', 0],
      ['a', 1],
      ['b', 2],
    ])
    const removed = rows[0]
    const without = rows.slice(1)
    assert.deepEqual(insertRowAt(without, removed, 0).map((row) => row.id), ['a', 'b', 'c'])
  })

  it('rolls an edit back only when that cell still has the unsaved value', () => {
    const previous = { id: CALOPS_ID, client: 'CalOps', monday: 'Kickoff' }
    const edited = applyPatch([previous], CALOPS_ID, { client: 'Nope', monday: 'Nope' })
    const newer = applyPatch(edited, CALOPS_ID, { monday: 'Kept' })
    assert.deepEqual(rollbackPatch(newer, CALOPS_ID, { client: 'Nope', monday: 'Nope' }, previous), [
      { id: CALOPS_ID, client: 'CalOps', monday: 'Kept' },
    ])
  })

  it('keeps the shared seed only as an offline fallback and ignores browser storage', () => {
    const rows = seedRosterRows()
    assert.equal(rows.length, 25)
    assert.equal(rows[0].client, 'Adopt-A-Hwy')
    assert.equal(rows[0].sortOrder, 0)
    assert.equal(rows[0].id, 'seed-0')
    assert.equal(rows[0].jira, '10388')
    assert.equal(rows[0].allocated, '33')
    assert.equal(rows[0].rate, '$175')
    assert.equal(rows[0].renewal, '4/1/2027')
    assert.equal(rows[1].renewal, '12/3/2026')
    assert.equal(rows.find((row) => row.client === 'Brandastic').renewal, 'MTM')
    assert.equal(rows.find((row) => row.client === 'Paragon Dental').jira, '13704')
    assert.equal(isSupabaseConfigured(), false)
    assert.equal(brandCareApiForPage().mode, 'seed')
    assert.equal(brandCareApiForPage().api, null)
  })
})

describe('brand care supabase api', () => {
  it('loads rows ordered by sort_order then created_at', async () => {
    const client = createFakeClient(() => ({
      data: [
        dbRow({ sort_order: 0, client: 'Adopt-A-Hwy', marketing_manager: 'Maxwell' }),
        dbRow({ id: FRIAR_ID, sort_order: 1, client: 'Friar Tux', marketing_manager: '' }),
      ],
      error: null,
    }))
    const rows = await createSupabaseRosterApi(client).load()
    assert.equal(client.calls[0].table, 'brand_care_roster')
    assert.deepEqual(client.calls[0].steps, [
      ['select', '*'],
      ['order', 'sort_order', { ascending: true }],
      ['order', 'created_at', { ascending: true }],
    ])
    assert.equal(rows[0].marketingManager, 'Maxwell')
    assert.equal(rows[1].client, 'Friar Tux')
  })

  it('writes a cell with updated_by and updated_at', async () => {
    const client = createFakeClient(() => ({ error: null }))
    await createSupabaseRosterApi(client, () => 'user-1').update(CALOPS_ID, { monday: 'Shipped the deck' })
    const op = client.calls[0]
    assert.equal(op.op, 'update')
    assert.equal(op.payload.monday, 'Shipped the deck')
    assert.equal(op.payload.updated_by, 'user-1')
    assert.match(op.payload.updated_at, /^\d{4}-\d{2}-\d{2}T/)
    assert.deepEqual(op.eq, ['id', CALOPS_ID])
  })

  it('inserts a new top row and returns the database uuid', async () => {
    const client = createFakeClient((op) => ({
      data: dbRow({
        id: FRIAR_ID,
        sort_order: op.payload.sort_order,
        client: '',
        marketing_manager: '',
        account_specialist: '',
        paid_media: '',
        monday: '',
      }),
      error: null,
    }))
    const created = await createSupabaseRosterApi(client, () => null).insert(blankRosterRow(-1))
    const op = client.calls[0]
    assert.equal(op.op, 'insert')
    assert.equal(op.payload.sort_order, -1)
    assert.equal(op.payload.updated_by, null)
    assert.equal(op.payload.client, '')
    assert.equal(op.payload.jira, '')
    assert.equal(op.payload.allocated, '')
    assert.equal(op.payload.rate, '')
    assert.equal(op.payload.renewal, '')
    assert.deepEqual(op.steps, [['select', '*'], ['single']])
    assert.equal(created.id, FRIAR_ID)
    assert.equal(created.sortOrder, -1)
  })

  it('deletes by id and persists a full 0-based order', async () => {
    const client = createFakeClient(() => ({ error: null }))
    const api = createSupabaseRosterApi(client, () => 'user-2')
    await api.remove(CALOPS_ID)
    assert.equal(client.calls[0].op, 'delete')
    assert.deepEqual(client.calls[0].eq, ['id', CALOPS_ID])

    await api.reorder([
      { id: FRIAR_ID, client: 'Friar Tux' },
      { id: CALOPS_ID, client: 'CalOps' },
    ])
    const updates = client.calls.slice(1)
    assert.deepEqual(updates.map((op) => [op.payload.sort_order, op.eq[1], op.payload.updated_by]), [
      [0, FRIAR_ID, 'user-2'],
      [1, CALOPS_ID, 'user-2'],
    ])
    assert.equal(updates[0].payload.updated_at, updates[1].payload.updated_at)
  })

  it('surfaces a failed save instead of treating it as saved', async () => {
    const client = createFakeClient(() => ({ error: { message: 'permission denied' } }))
    await assert.rejects(
      () => createSupabaseRosterApi(client, () => 'user-1').update(CALOPS_ID, { client: 'Nope' }),
      /permission denied/,
    )
  })
})
