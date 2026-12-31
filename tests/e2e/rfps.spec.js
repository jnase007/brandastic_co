import { test, expect } from '@playwright/test'
import { educationRfps } from '../../src/data/educationRfps.js'
import { nonEducationMarketingRfps } from '../../src/data/nonEducationMarketingRfps.js'
import { daysLeftLabel, formatRfpDateLong, localIso, summarizeRfps, upcomingEvents } from '../../src/lib/rfps.js'

const trackedRfps = [...educationRfps, ...nonEducationMarketingRfps]

const PROGRESS_URL = '**/rest/v1/education_rfp_progress**'
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'content-type': 'application/json',
}

function rowBody(body) {
  if (Array.isArray(body)) return body[0] || {}
  return body || {}
}

async function openClosedSection(page) {
  const closed = page.getByTestId('rfp-closed')
  const isOpen = await closed.evaluate((node) => node.open)
  if (!isOpen) await closed.locator('summary').click()
}

async function mockRfpProgress(page, handler) {
  await page.route(PROGRESS_URL, async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS, body: '' })
      return
    }
    await handler(route, request)
  })
}

test.describe('education RFPs', () => {
  test('tracker shows every open solicitation and the sales login gate', async ({ page }) => {
    await mockRfpProgress(page, async (route) => {
      await route.fulfill({
        status: 401,
        headers: CORS,
        body: JSON.stringify({ message: 'unauthorized' }),
      })
    })
    const summary = summarizeRfps(trackedRfps, new Date())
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

    const longwoodRecord = [...summary.open, ...summary.closed].find((rfp) => rfp.id === 'longwood-lu214-27-008')
    const rioRecord = [...summary.open, ...summary.closed].find((rfp) => rfp.id === 'rio-hondo-2125')
    if (longwoodRecord.past || rioRecord.past) {
      await openClosedSection(page)
    }
    const longwood = longwoodRecord.past
      ? page.locator('article[data-testid="rfp-closed-card"][data-rfp-id="longwood-lu214-27-008"]')
      : page.locator('tr[data-rfp-id="longwood-lu214-27-008"]')
    const rio = rioRecord.past
      ? page.locator('article[data-testid="rfp-closed-card"][data-rfp-id="rio-hondo-2125"]')
      : page.locator('tr[data-rfp-id="rio-hondo-2125"]')
    await expect(longwood).toContainText(daysLeftLabel(longwoodRecord.past ? -1 : longwoodRecord.daysLeft))
    await expect(longwood).toContainText('11:00 AM PT')
    await expect(longwood.getByTestId('rfp-value')).toContainText('Not stated ($36K–$108K/yr draft retainers)')
    await expect(longwood.getByTestId('rfp-value')).toContainText('Brandastic draft')
    if (!longwoodRecord.past) {
      await expect(longwood).toContainText('Crystal Havens')
      await expect(longwood.getByRole('link', { name: 'havenscl@longwood.edu' })).toHaveAttribute('href', 'mailto:havenscl@longwood.edu')
      await expect(longwood.getByRole('link', { name: /434-395-2316/ })).toHaveAttribute('href', 'tel:4343952316')
    }
    await expect(rio.getByTestId('rfp-value')).toContainText('$450K total all-in (passed)')
    await expect(rio.getByTestId('rfp-value')).toContainText('Official RFP')
    await expect(rio.getByTestId('rfp-value')).toContainText('agency fee share not broken out')

    const tamusaRecord = [...summary.open, ...summary.closed].find((rfp) => rfp.id === 'tamusa-rfp-27-4013')
    if (tamusaRecord.past) {
      await openClosedSection(page)
    }
    const tamusa = tamusaRecord.past
      ? page.locator('article[data-testid="rfp-closed-card"][data-rfp-id="tamusa-rfp-27-4013"]')
      : page.locator('tr[data-rfp-id="tamusa-rfp-27-4013"]')
    if (!tamusaRecord.past) {
      await expect(tamusa).toContainText('Cherise Toler')
      await expect(tamusa).toContainText('AggieBid')
      await expect(tamusa).toContainText('VSM/XLEagle')
      await expect(tamusa.getByRole('link', { name: 'ctoler@tamu.edu' })).toHaveAttribute('href', 'mailto:ctoler@tamu.edu')
    }
    const tamusaValue = tamusa.getByTestId('rfp-value')
    await expect(tamusaValue).toContainText('Est. Value')
    await expect(tamusaValue).toContainText('$530.4K fees / 3 yrs (Brandastic bid)')
    await expect(tamusaValue).toContainText('Brandastic bid')
    await expect(tamusaValue).toContainText('Paid media is pass-through at 0% markup.')

    const tamusaSignoff = tamusa.getByTestId('rfp-signoff')
    await expect(tamusaSignoff.getByTestId('rfp-signoff-count')).toHaveText('0/6')
    await expect(tamusaSignoff.getByRole('checkbox')).toHaveCount(6)
    await expect(tamusaSignoff.getByText('1. Melissa')).toBeVisible()
    await expect(tamusaSignoff.getByTestId('rfp-step-1')).toHaveAccessibleName('1. Melissa — Download RFP & Files')
    await expect(tamusaSignoff.getByText('Download RFP & Files')).toBeVisible()
    await expect(tamusaSignoff.getByText('2. Melissa')).toBeVisible()
    await expect(tamusaSignoff.getByText('Set up RFP from past RFPs')).toBeVisible()
    await expect(tamusaSignoff.getByText('3. Erin')).toBeVisible()
    await expect(tamusaSignoff.getByText('Review & gather docs (COI, etc.)')).toBeVisible()
    await expect(tamusaSignoff.getByText('4. Justin')).toBeVisible()
    await expect(tamusaSignoff.getByText('Sign & prep final docs')).toBeVisible()
    await expect(tamusaSignoff.getByText('5. Melissa')).toBeVisible()
    await expect(tamusaSignoff.getByText('Final review & approve')).toBeVisible()
    await expect(tamusaSignoff.getByText('6. Justin')).toBeVisible()
    await expect(tamusaSignoff.getByText('Submits')).toBeVisible()
    await expect(tamusa.getByTestId('rfp-status')).toHaveValue('Reviewing')
    await expect(tamusa.getByTestId('rfp-date-submitted-label')).toHaveText('Not submitted')
    await expect(tamusa.getByTestId('rfp-due-date')).toHaveText('December 22, 2026')
    await expect(tamusa.getByTestId('rfp-due-month')).toHaveText('December')
    await expect(tamusa.getByTestId('rfp-due-month')).toHaveAttribute('data-due-tone', 'rose')
    await expect(tamusa.getByTestId('rfp-due-month')).toHaveClass(/bg-rose-100/)
    await expect(tamusa.getByTestId('rfp-due')).toContainText('12:00 PM PT')

    const dsuDue = page.locator('tr[data-rfp-id="dsu-27001-marketing"]').getByTestId('rfp-due')
    await expect(dsuDue.getByTestId('rfp-due-date')).toHaveText('January 11, 2027')
    await expect(dsuDue.getByTestId('rfp-due-month')).toHaveText('January')
    await expect(dsuDue.getByTestId('rfp-due-month')).toHaveAttribute('data-due-tone', 'sky')
    await expect(dsuDue.getByTestId('rfp-due-month')).toHaveClass(/bg-sky-100/)

    const cpccDue = page.locator('tr[data-rfp-id="cpcc-88-270002-ph"]').getByTestId('rfp-due')
    await expect(cpccDue.getByTestId('rfp-due-date')).toHaveText('February 19, 2027')
    await expect(cpccDue.getByTestId('rfp-due-month')).toHaveText('February')
    await expect(cpccDue.getByTestId('rfp-due-month')).toHaveAttribute('data-due-tone', 'teal')
    await expect(cpccDue.getByTestId('rfp-due-month')).toHaveClass(/bg-teal-100/)
    if (longwoodRecord.past) {
      await expect(longwood.getByTestId('rfp-signoff-count')).toHaveText('0/6')
      await expect(longwood.getByRole('checkbox')).toHaveCount(6)
      await expect(longwood.getByTestId('rfp-due-date')).toHaveText('December 11, 2026')
      await expect(longwood.getByTestId('rfp-due-month')).toHaveClass(/bg-rose-100/)
    }

    await expect(page.locator('tr[data-rfp-id="dsu-27001-marketing"]').getByTestId('rfp-value')).toContainText('Official Q&A')
    await expect(page.locator('tr[data-rfp-id="dsu-27001-marketing"]').getByTestId('rfp-value')).toContainText('~$650K/yr all-in (3–5 yrs)')
    await expect(page.locator('tr[data-rfp-id="umich-ross-rfp-0012471"]').getByTestId('rfp-value')).toContainText('Media only')
    await expect(page.locator('tr[data-rfp-id="umich-ross-rfp-0012471"]').getByTestId('rfp-value')).toContainText('agency fees not stated')
    await expect(page.locator('tr[data-rfp-id="katy-rfp-2606ab"]').getByTestId('rfp-value')).toContainText('Not disclosed')
    await expect(page.locator('tr[data-rfp-id="arizona-rfx0000043"]').getByTestId('rfp-value')).toContainText('Unconfirmed est.')
    await expect(page.locator('tr[data-rfp-id="dallas-isd-sw-250461"]').getByTestId('rfp-value')).toContainText('Prior pool cap')

    await expect(page.locator('tr[data-rfp-id="suny-albany-2140160"]')).toContainText('kurure-cruz@albany.edu')
    await expect(page.locator('tr[data-rfp-id="dsu-27001-marketing"]')).toContainText('Andrew.Sogn@dsu.edu')
    await expect(page.locator('tr[data-rfp-id="umich-ross-rfp-0012471"]')).toContainText('pricejff@umich.edu')
    const upcomingLabels = new Set(upcomingEvents(trackedRfps, new Date()).map((event) => event.label))
    await expect(page.getByTestId('rfp-timeline')).toContainText('Proposal due')
    if (upcomingLabels.has('Pre-proposal')) {
      await expect(page.getByTestId('rfp-timeline')).toContainText('Pre-proposal')
    }
    if (upcomingLabels.has('Questions due')) {
      await expect(page.getByTestId('rfp-timeline')).toContainText('Questions due')
    }
    await expect(page.getByTestId('rfp-calendar')).toContainText('December 2026')

    await expect(page.getByTestId('rfp-filter-work-type-all')).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('rfp-filter-work-type-all')).toContainText(`${trackedRfps.length} RFPs`)
    await expect(page.getByTestId('rfp-filter-sector-all')).toContainText(`${trackedRfps.length} RFPs`)
    await expect(page.getByTestId('rfp-filter-sector-education')).toContainText(`${educationRfps.length} RFPs`)
    await expect(page.getByTestId('rfp-filter-sector-non-education')).toContainText(`${nonEducationMarketingRfps.length} RFPs`)
    await expect(page.getByTestId('rfp-filter-work-type-websites')).toContainText('Websites')
    await expect(page.getByTestId('rfp-filter-work-type-marketing')).toContainText('Marketing')
    const websitesOpen = summary.open.filter((rfp) => rfp.workTypes.includes('websites') && rfp.platform !== 'other')
    const marketingOpen = summary.open.filter((rfp) => rfp.workTypes.includes('marketing'))
    await page.getByTestId('rfp-filter-work-type-websites').click()
    await expect(page.getByTestId('rfp-filter-work-type-websites')).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('rfp-row')).toHaveCount(websitesOpen.length)
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]')).toBeVisible()
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]').getByTestId('rfp-work-type')).toHaveText('Websites · Marketing')
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]')).toContainText('University of Pittsburgh, Office of Admissions and Financial Aid')
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]')).toContainText('RFP No. FY2027-30834-SVC')
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]').getByRole('link', { name: 'Portal' })).toHaveAttribute('href', 'https://ppt.pitt.edu/sites/default/files/rfp_-_web_design_development_and_maintenance_services_-_university_of_pittsburgh_rfp_no._fy2027-30834-svc.pdf')
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]').getByTestId('rfp-platform')).toHaveText('WordPress required')
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]')).toBeVisible()
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]')).toContainText('Cabrillo College')
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]').getByTestId('rfp-platform')).toHaveText('Open / CMS of our choice')
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]').getByTestId('rfp-value')).toContainText('$135K base (Brandastic bid)')
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]').getByRole('link', { name: 'Portal' })).toHaveAttribute('href', 'https://www.cabrillo.edu/purchasing/bids/2027/')
    await page.getByTestId('rfp-filter-work-type-marketing').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(marketingOpen.length)
    await expect(page.locator('tr[data-rfp-id="pitt-fy2027-30834-svc"]')).toBeVisible()
    await expect(page.locator('tr[data-rfp-id="eos-website-rfq"]')).toHaveCount(0)
    await page.getByTestId('rfp-filter-work-type-all').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.length)

    await page.getByTestId('rfp-filter-sector-non-education').click()
    await expect(page.getByTestId('rfp-filter-sector-non-education')).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.sector === 'Non-education').length)
    await expect(page.locator('tr[data-rfp-id="mtc-lpa-rfq-29368"]')).toBeVisible()
    await expect(page.locator('tr[data-rfp-id="mtc-lpa-rfq-29368"]').getByTestId('rfp-sector')).toHaveText('Non-education')
    await expect(page.locator('tr[data-rfp-id="puyallup-destination-marketing"]')).toBeVisible()
    await expect(page.locator('tr[data-rfp-id="longwood-lu214-27-008"]')).toHaveCount(0)
    await page.getByTestId('rfp-filter-work-type-websites').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(0)
    await page.getByTestId('rfp-filter-work-type-marketing').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.sector === 'Non-education').length)
    await page.getByTestId('rfp-filter-sector-education').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.sector !== 'Non-education' && rfp.workTypes.includes('marketing')).length)
    await expect(page.locator('tr[data-rfp-id="mtc-lpa-rfq-29368"]')).toHaveCount(0)
    await page.getByTestId('rfp-filter-sector-all').click()
    await page.getByTestId('rfp-filter-work-type-all').click()
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.length)
    await expect(page.locator('tr[data-rfp-id="cabrillo-rfp-27-01"]').getByTestId('rfp-sector')).toHaveText('Education')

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

    const shared = page.getByTestId('rfp-shared-docs')
    await expect(shared.getByRole('heading', { name: 'Shared RFP docs' })).toBeVisible()
    const folder = shared.getByRole('link', { name: /Education RFPs 2027/ })
    await expect(folder).toHaveAttribute('href', 'https://drive.google.com/drive/folders/0AGpPJ-xd6EmcUk9PVA')
    await expect(folder).toHaveAttribute('target', '_blank')
    await expect(shared.getByText('Template', { exact: true })).toHaveCount(0)
    await expect(shared.getByText('Tracker', { exact: true })).toHaveCount(0)
    await expect(shared.getByText('Deck template', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /RFP Response Template/ })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /School Target List/ })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /RonaldReagan/ })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Brandastic_RFP_TEMPLATE/ })).toHaveCount(0)

    const longwoodFolder = longwood.getByRole('link', { name: 'Drive Folder' })
    await expect(longwoodFolder).toHaveCount(1)
    await expect(longwoodFolder).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1IwEa6a7j8xAKIntO8uNpdDFuNr7eBRll')
    await expect(longwoodFolder).toHaveAttribute('target', '_blank')
    await expect(longwood.getByRole('link', { name: /Vol 1 Technical/ })).toHaveCount(0)
    await expect(tamusa.getByRole('link', { name: 'Drive Folder' })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1IY87SWZ1WxvxQt-QAm33AoDd-3JVUrKx')
    await expect(page.locator('tr[data-rfp-id="dsu-27001-marketing"]').getByRole('link', { name: 'Drive Folder' })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1diE-_2jCMdcmX6JodZn6qy2guVcAxBGF')
    await expect(page.locator('tr[data-rfp-id="garrison-rfp-2026-111601"]').getByRole('link', { name: 'Drive Folder' })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1WBNIj9SoFIOYg4NWZ53exuhxRlOl9FxU')
    await expect(rio).toContainText('No folder yet')
    await expect(rio.getByRole('link', { name: 'Drive Folder' })).toHaveCount(0)

    const katy = page.locator('tr[data-rfp-id="katy-rfp-2606ab"]')
    const katyFolder = katy.getByRole('link', { name: 'Drive Folder' })
    await expect(katyFolder).toHaveCount(1)
    await expect(katyFolder).toHaveAttribute('href', 'https://drive.google.com/drive/folders/1dJ1q4OILrr7weCGIMqWbYstHELMzB_mv')
    await expect(katyFolder).toHaveAttribute('target', '_blank')
    await expect(katy.getByRole('link', { name: /Questions for Dec 14/ })).toHaveCount(0)
    await expect(katy.getByRole('button', { name: 'Forms (11)' })).toHaveCount(0)
    await expect(katy.getByRole('link', { name: /Form 1295/ })).toHaveCount(0)
    await expect(katy.getByRole('link', { name: /Response \(DRAFT\)/ })).toHaveCount(0)
    await expect(katy.getByTestId('rfp-value')).toContainText('Not disclosed')

    await page.getByRole('columnheader', { name: 'Agency' }).getByRole('button').click()
    await expect(page.getByRole('columnheader', { name: 'Agency' })).toHaveAttribute('aria-sort', 'ascending')

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: '/opt/cursor/artifacts/rfps-desktop.png', fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByTestId('rfp-card')).toHaveCount(summary.open.length)
    await expect(page.getByTestId('rfp-card').first()).toBeVisible()
    await expect(page.getByTestId('rfp-row').first()).toBeHidden()
    if (tamusaRecord.past) {
      await openClosedSection(page)
    }
    const mobileTamusa = tamusaRecord.past
      ? page.locator('article[data-testid="rfp-closed-card"][data-rfp-id="tamusa-rfp-27-4013"]')
      : page.locator('article[data-rfp-id="tamusa-rfp-27-4013"]')
    await expect(mobileTamusa.getByTestId('rfp-value')).toContainText('$530.4K fees / 3 yrs (Brandastic bid)')
    await expect(mobileTamusa.getByTestId('rfp-signoff')).toBeVisible()
    await expect(mobileTamusa.getByTestId('rfp-signoff-count')).toHaveText('0/6')
    await expect(mobileTamusa.getByRole('checkbox')).toHaveCount(6)
    await expect(mobileTamusa.getByTestId('rfp-due-date')).toHaveText('December 22, 2026')
    await expect(mobileTamusa.getByTestId('rfp-due-month')).toHaveAttribute('data-due-tone', 'rose')
    await expect(mobileTamusa.getByTestId('rfp-due-month')).toHaveClass(/bg-rose-100/)
    await expect(page.locator('article[data-rfp-id="pitt-fy2027-30834-svc"]').getByTestId('rfp-work-type')).toHaveText('Websites · Marketing')
    await expect(page.locator('article[data-rfp-id="pitt-fy2027-30834-svc"]').getByTestId('rfp-platform')).toHaveText('WordPress required')
    await page.getByTestId('rfp-filter-work-type-websites').click()
    await expect(page.getByTestId('rfp-card')).toHaveCount(websitesOpen.length)
    await expect(page.locator('article[data-rfp-id="pitt-fy2027-30834-svc"]')).toBeVisible()
    await expect(page.locator('article[data-rfp-id="cabrillo-rfp-27-01"]')).toBeVisible()
    await expect(page.locator('article[data-rfp-id="cabrillo-rfp-27-01"]').getByTestId('rfp-platform')).toHaveText('Open / CMS of our choice')
    await page.getByTestId('rfp-filter-work-type-all').click()
    await expect(page.getByTestId('rfp-card')).toHaveCount(summary.open.length)
    await expect(page.locator('article[data-rfp-id="katy-rfp-2606ab"]').getByTestId('rfp-value')).toContainText('Budget not disclosed')
    await expect(page.locator('article[data-rfp-id="longwood-lu214-27-008"]').getByRole('link', { name: 'Drive Folder' })).toBeVisible()
    await expect(page.locator('article[data-rfp-id="longwood-lu214-27-008"]').getByRole('link', { name: /Vol 1 Technical/ })).toHaveCount(0)
    await expect(page.locator('article[data-rfp-id="rio-hondo-2125"]')).toContainText('No folder yet')
    const katyCard = page.locator('article[data-rfp-id="katy-rfp-2606ab"]')
    await expect(katyCard.getByRole('button', { name: 'Forms (11)' })).toHaveCount(0)
    await expect(katyCard.getByRole('link', { name: 'Drive Folder' })).toHaveCount(1)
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

  test('sign-off, status, and submitted date save to Supabase and roll back on failure', async ({ page }) => {
    const writes = []
    let failWrites = false
    await mockRfpProgress(page, async (route, request) => {
      if (request.method() === 'GET') {
        await route.fulfill({
          status: 200,
          headers: CORS,
          body: JSON.stringify([
            {
              rfp_id: 'tamusa-rfp-27-4013',
              status: 'reviewing',
              date_submitted: null,
              step1_aimee_download: true,
              step2_melissa_setup: true,
              step3_erin_review_coi: false,
              step4_justin_sign_prep: false,
              step5_melissa_approve: false,
              step6_justin_submit: false,
            },
          ]),
        })
        return
      }
      if (failWrites) {
        await route.fulfill({
          status: 400,
          headers: CORS,
          body: JSON.stringify({ message: 'save failed' }),
        })
        return
      }
      writes.push({ url: request.url(), body: rowBody(request.postDataJSON()) })
      await route.fulfill({
        status: 201,
        headers: CORS,
        body: JSON.stringify([rowBody(request.postDataJSON())]),
      })
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/dev/rfps')
    await expect(page.getByRole('heading', { name: 'Education RFPs' })).toBeVisible()

    const summary = summarizeRfps(trackedRfps, new Date())
    const tamusaRecord = [...summary.open, ...summary.closed].find((rfp) => rfp.id === 'tamusa-rfp-27-4013')
    if (tamusaRecord.past) {
      await openClosedSection(page)
    }
    const tamusa = tamusaRecord.past
      ? page.locator('article[data-testid="rfp-closed-card"][data-rfp-id="tamusa-rfp-27-4013"]')
      : page.locator('tr[data-rfp-id="tamusa-rfp-27-4013"]')
    await expect(tamusa.getByTestId('rfp-signoff-count')).toHaveText('2/6')
    await expect(tamusa.getByTestId('rfp-status')).toHaveValue('Reviewing')
    await expect(tamusa.getByTestId('rfp-step-1')).toBeChecked()
    await expect(tamusa.getByTestId('rfp-step-1')).toHaveAccessibleName('1. Melissa — Download RFP & Files')
    await expect(tamusa.getByTestId('rfp-step-2')).toBeChecked()
    await expect(page.getByTestId('rfp-kpi-progress')).toContainText(String(summary.inProgress.length))
    await page.getByTestId('rfp-filter-status').selectOption('Reviewing')
    await expect(page.getByTestId('rfp-row')).toHaveCount(summary.open.filter((rfp) => rfp.id === 'tamusa-rfp-27-4013' || rfp.status === 'Reviewing').length)
    await page.getByTestId('rfp-filter-status').selectOption('all')

    const suny = page.locator('tr[data-rfp-id="suny-albany-2140160"]')
    await suny.getByTestId('rfp-step-6').click()
    const today = localIso(new Date())
    await expect(suny.getByTestId('rfp-step-6')).toBeChecked()
    await expect(suny.getByTestId('rfp-signoff-count')).toHaveText('1/6')
    await expect(suny.getByTestId('rfp-status')).toHaveValue('Submitted')
    await expect(suny.getByTestId('rfp-date-submitted-label')).toHaveText(formatRfpDateLong(today))
    await expect.poll(() => writes.length).toBeGreaterThan(0)
    const stepWrite = writes.at(-1)
    expect(stepWrite.url).toContain('on_conflict=rfp_id')
    expect(stepWrite.body.rfp_id).toBe('suny-albany-2140160')
    expect(stepWrite.body.status).toBe('submitted')
    expect(stepWrite.body.date_submitted).toBe(today)
    expect(stepWrite.body.step6_justin_submit).toBe(true)
    expect(stepWrite.body.step1_aimee_download).toBe(false)
    expect(stepWrite.body.updated_by).toBeNull()
    expect(stepWrite.body.updated_at).toBeTruthy()

    await suny.getByTestId('rfp-status').selectOption('Won')
    await expect(suny.getByTestId('rfp-status')).toHaveValue('Won')
    await expect.poll(() => writes.at(-1)?.body?.status).toBe('won')

    await suny.getByTestId('rfp-date-submitted').fill('2026-12-01')
    await expect(suny.getByTestId('rfp-date-submitted-label')).toHaveText('December 1, 2026')
    await expect.poll(() => writes.at(-1)?.body?.date_submitted).toBe('2026-12-01')

    failWrites = true
    await suny.getByTestId('rfp-step-1').click()
    await expect(suny.getByTestId('rfp-save-error')).toHaveText('Could not save. Try again.')
    await expect(suny.getByTestId('rfp-step-1')).not.toBeChecked()
    await expect(suny.getByTestId('rfp-status')).toHaveValue('Won')
  })
})
