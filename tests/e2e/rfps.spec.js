import { test, expect } from '@playwright/test'
import { educationRfps } from '../../src/data/educationRfps.js'
import { daysLeftLabel, summarizeRfps } from '../../src/lib/rfps.js'

test.describe('education RFPs', () => {
  test('tracker shows every open solicitation and the sales login gate', async ({ page }) => {
    const summary = summarizeRfps(educationRfps, new Date())
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/dev/rfps')
    await expect(page.getByRole('heading', { name: 'Education RFPs' })).toBeVisible({ timeout: 30000 })
    await expect(page.getByTestId('rfp-kpi-open')).toContainText(String(summary.open.length))
    await expect(page.getByTestId('rfp-kpi-soon')).toContainText(String(summary.dueSoon.length))
    await expect(page.getByTestId('rfp-kpi-progress')).toContainText(String(summary.inProgress.length))
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.length)
    await expect(page.getByTestId('rfp-row').first()).toBeVisible()
    await expect(page.getByTestId('rfp-card').first()).toBeHidden()
    await expect(page.getByTestId('rfp-closed')).toContainText(String(summary.closed.length))

    const longwood = page.locator('tr[data-rfp-id="longwood-lu214-27-008"]')
    const longwoodRecord = [...summary.open, ...summary.closed].find((rfp) => rfp.id === 'longwood-lu214-27-008')
    await expect(longwood).toContainText('Crystal Havens')
    await expect(longwood).toContainText(daysLeftLabel(longwoodRecord.past ? -1 : longwoodRecord.daysLeft))
    await expect(longwood).toContainText('11:00 AM PT')
    await expect(longwood.getByRole('link', { name: 'havenscl@longwood.edu' })).toHaveAttribute('href', 'mailto:havenscl@longwood.edu')
    await expect(longwood.getByRole('link', { name: /434-395-2316/ })).toHaveAttribute('href', 'tel:4343952316')

    const tamusa = page.locator('tr[data-rfp-id="tamusa-rfp-27-4013"]')
    await expect(tamusa).toContainText('Cherise Toler')
    await expect(tamusa).toContainText('AggieBid')
    await expect(tamusa).toContainText('VSM/XLEagle')
    await expect(tamusa.getByRole('link', { name: 'ctoler@tamu.edu' })).toHaveAttribute('href', 'mailto:ctoler@tamu.edu')

    await expect(page.locator('tr[data-rfp-id="suny-albany-2140160"]')).toContainText('kurure-cruz@albany.edu')
    await expect(page.locator('tr[data-rfp-id="dsu-27001-marketing"]')).toContainText('Andrew.Sogn@dsu.edu')
    await expect(page.locator('tr[data-rfp-id="umich-ross-rfp-0012471"]')).toContainText('pricejff@umich.edu')
    await expect(page.getByTestId('rfp-timeline')).toContainText('Pre-proposal')
    await expect(page.getByTestId('rfp-calendar')).toContainText('December 2026')

    await page.getByTestId('rfp-filter-fit').selectOption('5')
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.fit === 5).length)
    await page.getByTestId('rfp-filter-fit').selectOption('all')
    await page.getByTestId('rfp-filter-status').selectOption('In progress')
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.inProgress.length)
    await page.getByTestId('rfp-filter-status').selectOption('all')
    await page.getByTestId('rfp-filter-state').selectOption('CA')
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.state === 'CA').length)
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.length)

    await page.getByRole('columnheader', { name: 'Agency' }).getByRole('button').click()
    await expect(page.getByRole('columnheader', { name: 'Agency' })).toHaveAttribute('aria-sort', 'ascending')

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/rfps-desktop.png', fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('rfp-card')).toHaveCount(summary.open.length)
    await expect(page.getByTestId('rfp-card').first()).toBeVisible()
    await expect(page.getByTestId('rfp-row').first()).toBeHidden()
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(mobileOverflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/rfps-mobile.png', fullPage: true })

    await page.goto('/dev/mobile-nav')
    await page.getByRole('button', { name: 'More' }).click()
    const rfpsLink = page.getByRole('link', { name: 'RFPs', exact: true })
    await rfpsLink.scrollIntoViewIfNeeded()
    await expect(rfpsLink).toHaveAttribute('href', '/rfps')
    await page.screenshot({ path: '/opt/cursor/artifacts/rfps-mobile-nav.png' })

    await page.goto('/rfps')
    await expect(page).toHaveURL(/\/login/)
  })
})
