/* global window, localStorage */
import { test, expect } from '@playwright/test'

const CALOPS_ID = '11111111-1111-4111-8111-111111111111'
const FRIAR_ID = '22222222-2222-4222-8222-222222222222'
const NEW_ID = '33333333-3333-4333-8333-333333333333'

async function installRoster(page, { fail = {}, gate = false } = {}) {
  await page.addInitScript(({ fail, gate }) => {
    const state = {
      rows: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          sortOrder: 0,
          client: 'CalOps',
          services: 'SEO',
          hours: '10',
          marketingManager: 'Stacy',
          accountSpecialist: '',
          coordinator: 'Chloe',
          paidMedia: '',
          seo: '',
          design: '',
          monday: 'Kickoff',
          jira: '10445',
          allocated: '120',
          rate: '$150',
          renewal: '6/10/2027',
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          sortOrder: 1,
          client: 'Friar Tux',
          services: 'Email',
          hours: '5',
          marketingManager: '',
          accountSpecialist: '',
          coordinator: '',
          paidMedia: 'Jonathan',
          seo: '',
          design: '',
          monday: '',
          jira: '10047',
          allocated: '10',
          rate: '',
          renewal: 'MTM',
        },
      ],
      log: [],
    }
    window.__BRAND_CARE_E2E_STATE__ = state
    window.__BRAND_CARE_E2E_FAIL__ = {
      load: Boolean(fail.load),
      update: Boolean(fail.update),
      insert: Boolean(fail.insert),
      remove: Boolean(fail.remove),
      reorder: Boolean(fail.reorder),
    }
    if (gate) {
      window.__BRAND_CARE_E2E_GATE__ = new Promise((resolve) => {
        window.__BRAND_CARE_E2E_RELEASE__ = resolve
      })
    }
    const failIf = async (op) => {
      state.log.push({ op, at: Date.now() })
      if (op === 'load' && window.__BRAND_CARE_E2E_GATE__) await window.__BRAND_CARE_E2E_GATE__
      if (window.__BRAND_CARE_E2E_FAIL__?.[op]) {
        const message = {
          load: 'Could not load the roster',
          update: 'Could not save that edit',
          insert: 'Could not add that client',
          remove: 'Could not remove that client',
          reorder: 'Could not save the new order',
        }[op]
        throw new Error(message)
      }
    }
    window.__BRAND_CARE_E2E_HANDLER__ = {
      async load() {
        await failIf('load')
        return state.rows.map((row) => ({ ...row }))
      },
      async update(id, patch) {
        state.log.push({ op: 'update', id, patch })
        if (window.__BRAND_CARE_E2E_FAIL__?.update) throw new Error('Could not save that edit')
        state.rows = state.rows.map((row) => (row.id === id ? { ...row, ...patch } : row))
      },
      async insert(row) {
        state.log.push({ op: 'insert', row })
        if (window.__BRAND_CARE_E2E_FAIL__?.insert) throw new Error('Could not add that client')
        const created = { ...row, id: '33333333-3333-4333-8333-333333333333' }
        state.rows = [created, ...state.rows]
        return created
      },
      async remove(id) {
        state.log.push({ op: 'remove', id })
        if (window.__BRAND_CARE_E2E_FAIL__?.remove) throw new Error('Could not remove that client')
        state.rows = state.rows.filter((row) => row.id !== id)
      },
      async reorder(rows) {
        state.log.push({
          op: 'reorder',
          ids: rows.map((row) => row.id),
          sort: rows.map((row) => row.sortOrder),
        })
        if (window.__BRAND_CARE_E2E_FAIL__?.reorder) throw new Error('Could not save the new order')
        state.rows = rows.map((row) => ({ ...row }))
      },
    }
    localStorage.setItem('brandastic-brand-care-roster', JSON.stringify([{ id: 'local', client: 'ZZZ Local Only' }]))
  }, { fail, gate })
}

async function openRoster(page, options) {
  await installRoster(page, options)
  await page.goto('/dev/brand-care')
}

async function editCell(cell, value, { enter = true } = {}) {
  await cell.getByRole('button').click()
  const field = cell.getByRole('textbox')
  await field.fill(value)
  if (enter) await field.press('Enter')
  else await field.blur()
}

async function dragRow(page, fromIndex, toIndex) {
  const handles = page.getByRole('button', { name: 'Drag to reorder' })
  const sourceBox = await handles.nth(fromIndex).boundingBox()
  const targetBox = await handles.nth(toIndex).boundingBox()
  const startX = sourceBox.x + sourceBox.width / 2
  const startY = sourceBox.y + sourceBox.height / 2
  const endY = toIndex < fromIndex ? targetBox.y + 4 : targetBox.y + targetBox.height - 4
  await page.mouse.move(startX, startY)
  await page.mouse.down()
  await page.mouse.move(startX, startY + 18, { steps: 6 })
  await page.mouse.move(startX, endY, { steps: 24 })
  await page.mouse.up()
}

test.describe('brand care roster', () => {
  test('loads the shared roster and ignores stale localStorage', async ({ page }) => {
    await openRoster(page, { gate: true })
    await expect(page.getByTestId('brand-care-loading')).toBeVisible()
    await page.evaluate(() => window.__BRAND_CARE_E2E_RELEASE__())
    await expect(page.getByRole('heading', { name: 'Brand Care' })).toBeVisible()
    await expect(page.getByTestId('brand-care-row')).toHaveCount(2)
    await expect(page.getByTestId('brand-care-row').nth(0)).toHaveAttribute('data-client', 'CalOps')
    await expect(page.getByTestId('brand-care-count')).toHaveText('2 clients')
    await expect(page.getByText('ZZZ Local Only')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => localStorage.getItem('brandastic-brand-care-roster'))).toBeNull()
  })

  test('shows the load error and retries', async ({ page }) => {
    await openRoster(page, { fail: { load: true } })
    await expect(page.getByTestId('brand-care-load-error')).toContainText('Could not load the roster')
    await page.evaluate(() => {
      window.__BRAND_CARE_E2E_FAIL__.load = false
    })
    await page.getByTestId('brand-care-retry').click()
    await expect(page.getByTestId('brand-care-row')).toHaveCount(2)
    await expect(page.getByText('CalOps')).toBeVisible()
  })

  test('edits a client, a role, and Monday notes', async ({ page }) => {
    await openRoster(page)
    const row = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    await expect(row).toBeVisible()
    const cells = row.getByRole('cell')

    await editCell(cells.nth(1), 'CalOps West')
    await expect(page.getByTestId('brand-care-status')).toHaveText('Saved')
    await expect(page.locator('[data-testid="brand-care-row"][data-client="CalOps West"]')).toBeVisible()

    const renamed = page.locator('[data-testid="brand-care-row"][data-client="CalOps West"]')
    await editCell(renamed.getByRole('cell').nth(6), 'Stacy P')
    await expect(renamed.getByRole('button', { name: 'Stacy P' })).toBeVisible()

    await renamed.getByRole('button', { name: 'Kickoff' }).click()
    const notes = renamed.getByRole('textbox')
    await notes.fill('Kickoff\nDeck is with the client')
    await notes.blur()
    await expect(renamed.getByText('Deck is with the client')).toBeVisible()

    const log = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.filter((entry) => entry.op === 'update'))
    expect(log.map((entry) => entry.patch)).toEqual([
      { client: 'CalOps West' },
      { marketingManager: 'Stacy P' },
      { monday: 'Kickoff\nDeck is with the client' },
    ])
    expect(log.every((entry) => entry.id === CALOPS_ID)).toBeTruthy()
  })

  test('rolls a failed edit back and shows the error', async ({ page }) => {
    await openRoster(page, { fail: { update: true } })
    const row = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    await editCell(row.getByRole('cell').nth(1), 'Nope')
    await expect(page.getByTestId('brand-care-status')).toHaveText('Could not save that edit')
    await expect(page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')).toBeVisible()
    await expect(page.locator('[data-testid="brand-care-row"][data-client="Nope"]')).toHaveCount(0)
  })

  test('adds a client at the top with the database id', async ({ page }) => {
    await openRoster(page)
    await page.getByRole('button', { name: 'Add client' }).click()
    await expect(page.getByTestId('brand-care-status')).toHaveText('Saved')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(3)
    await expect(page.getByTestId('brand-care-row').first()).toHaveAttribute('data-client', '')
    const inserted = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.find((entry) => entry.op === 'insert'))
    expect(inserted.row.sortOrder).toBe(-1)
    expect(inserted.row.client).toBe('')
    await expect(page.locator(`[data-testid="brand-care-row"][data-client=""]`)).toHaveAttribute('data-client', '')
    const ids = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.rows.map((row) => row.id))
    expect(ids[0]).toBe(NEW_ID)
  })

  test('does not add a row when insert fails', async ({ page }) => {
    await openRoster(page, { fail: { insert: true } })
    await page.getByRole('button', { name: 'Add client' }).click()
    await expect(page.getByTestId('brand-care-status')).toHaveText('Could not add that client')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(2)
  })

  test('removes a client after confirmation', async ({ page }) => {
    await openRoster(page)
    await page.getByRole('button', { name: 'Remove client' }).first().click()
    const dialog = page.locator('.fixed')
    await expect(dialog.getByText('Are you sure you want to remove this?')).toBeVisible()
    await expect(dialog.getByText('CalOps')).toBeVisible()
    await page.getByRole('button', { name: 'Remove', exact: true }).click()
    await expect(page.getByTestId('brand-care-status')).toHaveText('Saved')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(1)
    await expect(page.getByTestId('brand-care-row')).toHaveAttribute('data-client', 'Friar Tux')
    const removed = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.find((entry) => entry.op === 'remove'))
    expect(removed.id).toBe(CALOPS_ID)
  })

  test('puts a client back when delete fails', async ({ page }) => {
    await openRoster(page, { fail: { remove: true } })
    await page.getByRole('button', { name: 'Remove client' }).first().click()
    await page.getByRole('button', { name: 'Remove', exact: true }).click()
    await expect(page.getByTestId('brand-care-status')).toHaveText('Could not remove that client')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(2)
    await expect(page.getByTestId('brand-care-row').first()).toHaveAttribute('data-client', 'CalOps')
  })

  test('saves a drag reorder as 0, 1, 2', async ({ page }) => {
    await openRoster(page)
    await dragRow(page, 1, 0)
    await expect(page.getByTestId('brand-care-row').first()).toHaveAttribute('data-client', 'Friar Tux')
    await expect(page.getByTestId('brand-care-status')).toHaveText('Saved')
    const reorder = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.find((entry) => entry.op === 'reorder'))
    expect(reorder.ids).toEqual([FRIAR_ID, CALOPS_ID])
    expect(reorder.sort).toEqual([0, 1])
  })

  test('restores the previous order when reorder fails', async ({ page }) => {
    await openRoster(page, { fail: { reorder: true } })
    await dragRow(page, 1, 0)
    await expect(page.getByTestId('brand-care-status')).toHaveText('Could not save the new order')
    await expect(page.getByTestId('brand-care-row').first()).toHaveAttribute('data-client', 'CalOps')
  })

  test('colors the same person once and keeps None neutral', async ({ page }) => {
    await page.goto('/dev/brand-care?e2e=offline')
    await expect(page.getByTestId('brand-care-count')).toHaveText('25 clients')

    const tonesFor = (name) => page.locator(`[data-assignee="${name}"]`).evaluateAll((nodes) => (
      nodes.map((node) => node.getAttribute('data-assignee-tone'))
    ))

    const aimee = await tonesFor('Aimee')
    expect(aimee.length).toBeGreaterThan(1)
    expect(new Set(aimee).size).toBe(1)
    expect(aimee[0]).not.toBe('neutral')

    const megan = await tonesFor('Megan')
    const sara = await tonesFor('Sara')
    expect(megan.length).toBeGreaterThan(1)
    expect(new Set(megan).size).toBe(1)
    expect(new Set(sara).size).toBe(1)
    expect(megan[0]).not.toBe(sara[0])
    expect(megan[0]).not.toBe(aimee[0])

    const brandastic = page.locator('[data-testid="brand-care-row"][data-client="Brandastic"]')
    await expect(brandastic.locator('[data-assignee="Megan"]')).toHaveAttribute('data-assignee-tone', megan[0])
    await expect(brandastic.locator('[data-assignee="Sara"]')).toHaveAttribute('data-assignee-tone', sara[0])
    await expect(brandastic.locator('[data-assignee="Megan"]')).toHaveClass(/bg-(blue|emerald|violet|amber|rose|cyan|indigo|teal|orange|fuchsia|lime|sky)-50/)

    const blank = page.locator('[data-assignee="N/A"]')
    await expect(blank).toHaveCount(1)
    await expect(blank).toHaveAttribute('data-assignee-tone', 'neutral')
    await expect(blank).toHaveClass(/bg-slate-100/)
    await expect(page.locator('[data-assignee="N"]')).toHaveCount(0)
    await expect(page.locator('[data-assignee="A"]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '+ Assign' }).first()).toBeAttached()

    expect(await page.locator('[data-renewal-tone="past"]').count()).toBeGreaterThan(0)
    expect(await page.locator('[data-renewal-tone="soon"]').count()).toBeGreaterThan(0)
    expect(await page.locator('[data-renewal-tone="neutral"]').count()).toBeGreaterThan(0)
  })

  test('falls back to the seed roster offline without crashing', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('brandastic-brand-care-roster', JSON.stringify([{ id: 'local', client: 'ZZZ Local Only' }]))
    })
    const hits = []
    page.on('request', (request) => {
      if (request.url().includes('brand_care_roster')) hits.push(request.url())
    })
    await page.goto('/dev/brand-care?e2e=offline')
    await expect(page.getByRole('heading', { name: 'Brand Care' })).toBeVisible()
    await expect(page.getByTestId('brand-care-count')).toHaveText('25 clients')
    await expect(page.getByTestId('brand-care-status')).toHaveText('Offline preview')
    await expect(page.getByText('Adopt-A-Hwy')).toBeVisible()
    await expect(page.getByText('ZZZ Local Only')).toHaveCount(0)
    expect(hits).toEqual([])
    await page.getByPlaceholder('Search clients…').fill('Wearparts')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(1)
    await page.getByPlaceholder('Search clients…').fill('MTM')
    await expect(page.getByTestId('brand-care-row')).toHaveCount(3)
    await expect(page.getByText('Brandastic')).toBeVisible()
    await expect(page.getByText('IPA 1031')).toBeVisible()
    await expect(page.getByText('Mono B Clothing')).toBeVisible()
  })

  test('edits jira, allocated hours, billable rate, and a month-to-month renewal', async ({ page }) => {
    await page.setViewportSize({ width: 2600, height: 900 })
    await openRoster(page)
    await expect(page.getByRole('columnheader', { name: 'Renewal Date' })).toBeVisible()
    const headers = (await page.getByRole('columnheader').allTextContents()).map((text) => text.trim())
    expect(headers.slice(0, 4)).toEqual([
      '',
      'Client',
      'Renewal Date',
      'Hours Used (This Month)',
    ])
    expect(headers.slice(-5)).toEqual([
      'Monday notes',
      'Jira Project ID',
      'Allocated Hours',
      'Billable Rate',
      '',
    ])
    const row = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    const cells = row.getByRole('cell')
    await expect(cells.nth(2).getByRole('button')).toHaveText('6/10/2027')
    await editCell(cells.nth(13), '10446')
    await editCell(cells.nth(14), '118')
    await editCell(cells.nth(15), '$160')
    await editCell(cells.nth(2), '4/1/2027')
    await editCell(cells.nth(2), 'MTM')
    await expect(row.getByRole('button', { name: 'MTM' })).toBeVisible()
    const log = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.filter((entry) => entry.op === 'update'))
    expect(log.map((entry) => entry.patch)).toEqual([
      { jira: '10446' },
      { allocated: '118' },
      { rate: '$160' },
      { renewal: '4/1/2027' },
      { renewal: 'MTM' },
    ])
  })

  test('shows hours used this month from the retainer cards and a dash when unmatched', async ({ page }) => {
    await page.addInitScript(() => {
      window.__BRAND_CARE_E2E_PROFIT__ = {
        bounds: { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' },
        clients: [
          { slug: 'calops', name: 'CalOps', jiraId: '10445', allocatedHours: 28 },
        ],
        entries: [
          { clientSlug: 'calops', date: '2026-12-04', minutes: 36 * 60 },
          { clientSlug: 'calops', date: '2026-11-20', minutes: 8 * 60 },
        ],
      }
    })
    await openRoster(page)
    const calops = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    await expect(calops.locator('[data-hours-used="over"]')).toHaveText('36 / 28 hrs')
    await expect(calops.locator('[data-hours-bar="over"]')).toHaveAttribute('data-hours-bar-fill', '100')
    await expect(calops.locator('[data-hours-bar="over"] .brand-care-hours-fill')).toHaveAttribute('style', /width:\s*100%/)
    const friar = page.locator('[data-testid="brand-care-row"][data-client="Friar Tux"]')
    await expect(friar.locator('[data-hours-used="missing"]')).toHaveText('—')
    await expect(friar.locator('[data-hours-bar]')).toHaveCount(0)
  })

  test('shows a green hours bar when logged hours are under allocation', async ({ page }) => {
    await page.addInitScript(() => {
      window.__BRAND_CARE_E2E_PROFIT__ = {
        bounds: { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' },
        clients: [
          { slug: 'calops', name: 'CalOps', jiraId: '10445', jiraKey: 'CALOPS', allocatedHours: 120 },
        ],
        entries: [
          { clientSlug: 'calops', date: '2026-12-04', minutes: 36 * 60 },
        ],
      }
    })
    await openRoster(page)
    const calops = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    await expect(calops.locator('[data-hours-used="ok"]')).toHaveText('36 / 120 hrs')
    await expect(calops.locator('[data-hours-bar="ok"]')).toHaveAttribute('data-hours-bar-fill', '30')
    await expect(calops.locator('[data-hours-bar="ok"] .brand-care-hours-fill')).toHaveAttribute('style', /width:\s*30%/)
  })

  test('hides the hours bar when a matched client has no allocated hours', async ({ page }) => {
    await page.addInitScript(() => {
      window.__BRAND_CARE_E2E_PROFIT__ = {
        bounds: { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' },
        clients: [
          { slug: 'calops', name: 'CalOps', jiraId: '10445', allocatedHours: null },
        ],
        entries: [
          { clientSlug: 'calops', date: '2026-12-04', minutes: 4 * 60 },
        ],
      }
    })
    await installRoster(page)
    await page.addInitScript(() => {
      const original = window.__BRAND_CARE_E2E_HANDLER__.load
      window.__BRAND_CARE_E2E_HANDLER__.load = async () => {
        const rows = await original()
        return rows.map((row) => (row.client === 'CalOps' ? { ...row, allocated: '' } : row))
      }
    })
    await page.goto('/dev/brand-care')
    const calops = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    await expect(calops.locator('[data-hours-used="ok"]')).toHaveText('4 hrs')
    await expect(calops.locator('[data-hours-bar]')).toHaveCount(0)
  })

  test('shows a dash for hours used when retainer data is unavailable', async ({ page }) => {
    await page.goto('/dev/brand-care?e2e=offline')
    await expect(page.getByRole('columnheader', { name: 'Hours Used (This Month)' })).toBeVisible()
    const revel = page.locator('[data-testid="brand-care-row"][data-client="Revel Private Wealth"]')
    await expect(revel.locator('[data-hours-used="missing"]')).toHaveText('—')
    await expect(revel.locator('[data-hours-bar]')).toHaveCount(0)
    await expect(page.getByRole('columnheader').nth(2)).toHaveText('Renewal Date')
  })

  test('opens Jira project links in a new tab and still edits the project id', async ({ page }) => {
    await page.addInitScript(() => {
      window.__BRAND_CARE_E2E_PROFIT__ = {
        bounds: { asOf: '2026-12-22', quarterStart: '2026-10-01', monthStart: '2026-12-01' },
        clients: [
          { slug: 'calops', name: 'CalOps', jiraId: '10445', jiraKey: 'CALOPS', allocatedHours: 120 },
        ],
        entries: [],
      }
    })
    await openRoster(page)
    const calops = page.locator('[data-testid="brand-care-row"][data-client="CalOps"]')
    const keyed = calops.getByRole('link', { name: '10445' })
    await expect(keyed).toHaveAttribute('href', 'https://brandastic.atlassian.net/browse/CALOPS')
    await expect(keyed).toHaveAttribute('target', '_blank')
    await expect(keyed).toHaveAttribute('rel', 'noopener noreferrer')

    const friar = page.locator('[data-testid="brand-care-row"][data-client="Friar Tux"]')
    const numeric = friar.getByRole('link', { name: '10047' })
    await expect(numeric).toHaveAttribute('href', 'https://brandastic.atlassian.net/issues/?jql=project%20%3D%2010047')
    await expect(numeric).toHaveAttribute('target', '_blank')
    await expect(numeric).toHaveAttribute('rel', 'noopener noreferrer')

    await calops.getByRole('button', { name: 'Edit Jira Project ID' }).click()
    const field = calops.getByRole('textbox', { name: 'Jira Project ID' })
    await field.fill('10446')
    await field.press('Enter')
    await expect(page.getByTestId('brand-care-status')).toHaveText('Saved')
    await expect(calops.getByRole('link', { name: '10446' })).toBeVisible()
    const log = await page.evaluate(() => window.__BRAND_CARE_E2E_STATE__.log.filter((entry) => entry.op === 'update'))
    expect(log.map((entry) => entry.patch)).toEqual([{ jira: '10446' }])
  })
})
