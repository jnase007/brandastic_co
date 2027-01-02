import { test, expect } from '@playwright/test'

const PROGRESS_URL = '**/rest/v1/education_rfp_progress**'
const LABOR_URL = '**/rest/v1/labor_rates**'
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'content-type': 'application/json',
}

async function mockReads(page) {
  await page.route(PROGRESS_URL, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS, body: '' })
      return
    }
    await route.fulfill({
      status: 200,
      headers: CORS,
      body: JSON.stringify([
        { rfp_id: 'longwood-lu214-27-008', status: 'submitted', date_submitted: '2026-12-11', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
        { rfp_id: 'uthsc-pharmacy-bid1000359', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
        { rfp_id: 'tamusa-rfp-27-4013', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
        { rfp_id: 'katy-rfp-2606ab', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: false },
        { rfp_id: 'garrison-rfp-2026-111601', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
        { rfp_id: 'dsu-27001-marketing', status: 'new', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: false, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
      ]),
    })
  })
  await page.route(LABOR_URL, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS, body: '' })
      return
    }
    await route.fulfill({
      status: 200,
      headers: CORS,
      body: JSON.stringify([
        { id: '1', name: 'Aimee McAfee', hourly: 40.64, position: 1, worker_type: 'employee', weekly_capacity: 32 },
        { id: '2', name: 'Melissa', hourly: 140, position: 2, worker_type: 'contractor', weekly_capacity: 7 },
        { id: '3', name: 'Justin Nassie', hourly: 83.9, position: 3, worker_type: 'employee', weekly_capacity: 40 },
      ]),
    })
  })
}

test.describe('RFP conversion page', () => {
  test('shows real tracker counts, editable assumptions, and a live queue', async ({ page }) => {
    await mockReads(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/dev/tam')
    await expect(page.getByRole('heading', { name: 'It is not a lack of RFPs. It is how we convert them.' })).toBeVisible({ timeout: 30000 })
    await expect(page.getByTestId('tam-stat-fit')).toContainText('of 56')
    await expect(page.getByTestId('tam-stat-submitted')).toContainText('3')
    await expect(page.getByTestId('tam-stat-won')).toContainText('0')
    await expect(page.getByTestId('tam-funnel-found')).toContainText('56')
    await expect(page.getByTestId('tam-biggest-leak')).toBeVisible()
    await expect(page.getByTestId('tam-queue-row').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open the RFP tracker' })).toHaveAttribute('href', '/rfps')
    await page.getByTestId('tam-input-win-rate').fill('20')
    await expect(page.getByTestId('tam-out-wins')).toBeVisible()
    await page.screenshot({ path: '/opt/cursor/artifacts/tam-desktop.png', fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('tam-queue-card').first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/tam-mobile.png', fullPage: true })
  })

  test('adds RFP conversion to sales navigation and keeps /tam behind login', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/dev/mobile-nav')
    await page.getByRole('button', { name: 'More' }).click()
    const link = page.getByRole('link', { name: 'RFP conversion', exact: true })
    await link.scrollIntoViewIfNeeded()
    await expect(link).toHaveAttribute('href', '/tam')
    await page.screenshot({ path: '/opt/cursor/artifacts/tam-mobile-nav.png' })

    await page.goto('/tam')
    await expect(page).toHaveURL(/\/login/)
  })
})
