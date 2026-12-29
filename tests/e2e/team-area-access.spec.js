import { test, expect } from '@playwright/test'

const privatePaths = [
  '/team',
  '/team/workflows',
  '/new_admin',
  '/admin',
  '/profitability/team',
  '/billing',
  '/people',
  '/scenarios',
  '/working',
  '/org-structure',
]

for (const path of privatePaths) {
  test(`anonymous ${path} redirects to login`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByTestId('access-denied')).toHaveCount(0)
  })
}

test('org chart is not a public static file', async ({ request }) => {
  const response = await request.get('/org-content/org-structure.html')
  const text = await response.text()
  expect(text).not.toContain('Agency Reporting Structure')
})

test('anonymous org chart API returns no chart', async ({ request }) => {
  const response = await request.get('/api/org-structure')
  expect([401, 403]).toContain(response.status())
  const text = await response.text()
  expect(text).not.toContain('Agency Reporting Structure')
})
