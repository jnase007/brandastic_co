import { test, expect } from '@playwright/test'

const PROGRESS_URL = '**/rest/v1/education_rfp_progress**'
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'content-type': 'application/json',
}

const LIVE_PROGRESS = [
  { rfp_id: 'longwood-lu214-27-008', status: 'submitted', date_submitted: '2026-12-11', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'tamusa-rfp-27-4013', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'uthsc-pharmacy-bid1000359', status: 'submitted', date_submitted: '2026-12-17', step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: true },
  { rfp_id: 'katy-rfp-2606ab', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: true, step4_justin_sign_prep: true, step5_melissa_approve: true, step6_justin_submit: false },
  { rfp_id: 'garrison-rfp-2026-111601', status: 'in_progress', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: true, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
  { rfp_id: 'dsu-27001-marketing', status: 'new', date_submitted: null, step1_aimee_download: true, step2_melissa_setup: false, step3_erin_review_coi: false, step4_justin_sign_prep: false, step5_melissa_approve: false, step6_justin_submit: false },
]

async function mockProgress(page) {
  await page.route(PROGRESS_URL, async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS, body: '' })
      return
    }
    await route.fulfill({ status: 200, headers: CORS, body: JSON.stringify(LIVE_PROGRESS) })
  })
}

test.describe('TAM conversion page', () => {
  test('shows live counts, editable assumptions, queue, and nav', async ({ page }) => {
    await mockProgress(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/dev/tam')
    await expect(page.getByRole('heading', { name: 'It is not a lack of RFPs. It is how we convert them.' })).toBeVisible({ timeout: 30000 })
    await expect(page.getByTestId('tam-convert-found')).toContainText('56')
    await expect(page.getByRole('heading', { name: 'How we win here' })).toBeVisible()
    await expect(page.getByTestId('tam-stat-found')).toContainText('56')
    await expect(page.getByTestId('tam-stat-submitted')).toContainText('3')
    await expect(page.getByTestId('tam-stat-won')).toContainText('0')
    await expect(page.getByTestId('tam-stat-fit')).toContainText('3')
    await expect(page.getByTestId('tam-biggest-leak')).toBeVisible()
    await expect(page.getByTestId('tam-queue-row')).toHaveCount(52)
    await expect(page.getByRole('link', { name: 'Open RFP tracker' })).toHaveAttribute('href', '/rfps')
    await expect(page.getByRole('link', { name: 'Open /rfps' })).toHaveAttribute('href', '/rfps')

    const winRate = page.getByTestId('tam-assumption-winRatePct')
    await winRate.fill('20')
    await expect(page.getByTestId('tam-capacity-outputs')).toContainText('20%')

    const overflow = await page.evaluate(() => globalThis.document.documentElement.scrollWidth - globalThis.document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/tam-desktop.png', fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('tam-queue-cards')).toBeVisible()
    await expect(page.getByTestId('tam-queue-table')).toBeHidden()
    const mobileOverflow = await page.evaluate(() => globalThis.document.documentElement.scrollWidth - globalThis.document.documentElement.clientWidth)
    expect(mobileOverflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/tam-mobile.png', fullPage: true })

    await page.goto('/dev/mobile-nav')
    await page.getByRole('button', { name: 'More' }).click()
    const tamLink = page.getByRole('link', { name: 'How we win', exact: true })
    await tamLink.scrollIntoViewIfNeeded()
    await expect(tamLink).toHaveAttribute('href', '/tam')

    await page.goto('/tam')
    await expect(page).toHaveURL(/\/login/)
  })
})
