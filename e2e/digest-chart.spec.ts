import { expect, test, type Page } from '@playwright/test'

async function clearDevice(page: Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    localStorage.clear()
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('FinanceTrackerDB')
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    })
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bento')
}

async function addSubscription(page: Page, name: string, amount: string, cadence = 'monthly') {
  await page.getByRole('button', { name: 'Subscriptions', exact: true }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Amount').fill(amount)
  await page.getByLabel('Cadence').selectOption(cadence)
  await page.getByRole('button', { name: 'Save subscription' }).click()
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await clearDevice(page)
})

test('Active subscriptions chart shows details without a duplicate billed line', async ({ page }) => {
  await addSubscription(page, 'Rent Share', '138.04', 'monthly')
  await addSubscription(page, 'Cloud Box', '120', 'annually')

  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Active subscriptions' })).toBeVisible()
  await expect(page.getByText('$138.04 / month · billed $138.04 monthly')).toHaveCount(0)
  await expect(page.getByRole('list')).toHaveCount(0)

  const rentSlice = page.getByRole('button', { name: /Rent Share:/ })
  await rentSlice.hover()
  await expect(page.getByTestId('pie-slice-details')).toContainText('Rent Share: $138.04 / month')
  await expect(page.getByTestId('pie-slice-details')).not.toContainText('billed $138.04 monthly')

  const cloudSlice = page.getByRole('button', { name: /Cloud Box:/ })
  await cloudSlice.focus()
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )
})

test('Back to top appears after scrolling and returns to the top on a phone viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  for (const name of ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot']) {
    await addSubscription(page, name, '12.00')
  }
  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const backToTop = page.getByRole('button', { name: 'Back to top' })
  await expect(backToTop).toBeVisible()
  const box = await backToTop.boundingBox()
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
  await backToTop.click()
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(20)
})
