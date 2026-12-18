/* eslint-env browser */
import { test, expect } from '@playwright/test'

async function useFallbackEstimatorData(page) {
  await page.route('**/api/profitability-data', (route) => route.abort())
  await page.route('**/*supabase*/**', (route) => route.abort())
}

test.describe('pricing estimator', () => {
  test('loads the approved Growth preset and keeps a single-column layout', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await useFallbackEstimatorData(page)
    await page.goto('/dev/estimator')
    await expect(page.getByRole('heading', { name: 'Brandastic Marketing Service & Pricing Estimator' })).toBeVisible()
    await expect(page.getByTestId('estimator-price')).toHaveText('$8,610')
    await expect(page.getByTestId('estimator-hours')).toHaveText('49.2')
    await expect(page.getByTestId('estimator-margin')).toHaveText('45.4%')
    await expect(page.getByTestId('estimator-onetime')).toHaveText('$0')
    await expect(page.getByRole('button', { name: 'Growth Multi-Channel' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Organic Social & Creative' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Photoshoots' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Live margin and internal economics' })).toBeVisible()
    await expect(page.getByText('Direct labor cost')).toHaveCount(0)

    const title = page.getByRole('heading', { name: 'Brandastic Marketing Service & Pricing Estimator' })
    const summary = page.getByTestId('estimator-summary')
    const titleBox = await title.boundingBox()
    const summaryBox = await summary.boundingBox()
    expect(titleBox.y).toBeGreaterThan(summaryBox.y + summaryBox.height - 1)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    await page.evaluate(() => window.scrollTo(0, 800))
    const pinned = await summary.boundingBox()
    expect(pinned.y).toBeGreaterThanOrEqual(-1)
    expect(pinned.y).toBeLessThan(8)
    await page.evaluate(() => window.scrollTo(0, 0))

    await page.getByRole('button', { name: 'Blank / Custom' }).click()
    await expect(page.getByTestId('estimator-price')).toHaveText('$0')
    await page.getByRole('button', { name: 'Growth Multi-Channel' }).click()
    await expect(page.getByTestId('estimator-price')).toHaveText('$8,610')

    await page.screenshot({ path: '/opt/cursor/artifacts/estimator-desktop.png', fullPage: true })
  })

  test('stays usable on a phone-width viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await useFallbackEstimatorData(page)
    await page.goto('/dev/estimator')
    await expect(page.getByTestId('estimator-price')).toHaveText('$8,610')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/estimator-mobile.png', fullPage: true })
  })
})
