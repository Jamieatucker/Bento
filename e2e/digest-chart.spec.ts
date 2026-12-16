import { expect, test, type Page } from '@playwright/test'

async function clearDevice(page: Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    localStorage.clear()
    sessionStorage.clear()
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
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill(name)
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

  const pie = page.getByRole('img', { name: /Active subscription spend/ })
  await pie.scrollIntoViewIfNeeded()
  const pieBox = await pie.boundingBox()
  expect(pieBox).toBeTruthy()
  // Hover the large slice away from its bounding-box center, which the smaller wedge covers.
  await page.mouse.move(pieBox!.x + pieBox!.width * 0.72, pieBox!.y + pieBox!.height * 0.58)
  await expect(page.getByTestId('pie-slice-details')).toContainText('Rent Share: $138.04 / month')
  await expect(page.getByTestId('pie-slice-details')).not.toContainText('billed $138.04 monthly')

  const cloudSlice = page.getByRole('button', { name: /Cloud Box:/ })
  await cloudSlice.focus()
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )
})

test('phone users can pick every subscription from 44px name chips', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await addSubscription(page, 'Rent Share', '138.04', 'monthly')
  await addSubscription(page, 'Cloud Box', '120', 'annually')
  await addSubscription(page, 'Tiny Add-on', '3', 'monthly')

  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  const legend = page.getByTestId('pie-slice-legend')
  await expect(legend).toBeVisible()
  await expect(page.getByText('Swipe the names below to see every item.')).toBeVisible()

  const chips = legend.getByRole('button')
  await expect(chips).toHaveCount(3)
  for (const name of ['Rent Share', 'Cloud Box', 'Tiny Add-on']) {
    const chip = legend.getByRole('button', { name: new RegExp(`^${name}:`) })
    await expect(chip).toBeVisible()
    const box = await chip.boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
  }

  await legend.getByRole('button', { name: /^Tiny Add-on:/ }).click()
  await expect(page.getByTestId('pie-slice-details')).toContainText('Tiny Add-on: $3.00 / month')
  await expect(page.getByText('$3.00 / month · billed $3.00 monthly')).toHaveCount(0)

  await legend.getByRole('button', { name: /^Cloud Box:/ }).click()
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('Digest restores the selected subscription after leaving the tab', async ({ page }) => {
  await addSubscription(page, 'Rent Share', '138.04', 'monthly')
  await addSubscription(page, 'Cloud Box', '120', 'annually')

  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  await page.getByRole('button', { name: /Cloud Box:/ }).focus()
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )

  await page.getByRole('button', { name: 'Subscriptions', exact: true }).click()
  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )
})

test('phone chip row moves with arrow keys', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await addSubscription(page, 'Rent Share', '138.04', 'monthly')
  await addSubscription(page, 'Cloud Box', '120', 'annually')
  await addSubscription(page, 'Tiny Add-on', '3', 'monthly')

  await page.getByRole('button', { name: 'Digest', exact: true }).click()
  const legend = page.getByTestId('pie-slice-legend')
  const rentChip = legend.getByRole('button', { name: /^Rent Share:/ })
  await rentChip.focus()
  await rentChip.press('ArrowRight')
  await expect(page.getByTestId('pie-slice-details')).toContainText(
    'Cloud Box: $10.00 / month · billed $120.00 annually',
  )
  await expect(legend.getByRole('button', { name: /^Cloud Box:/ })).toBeFocused()

  await legend.getByRole('button', { name: /^Cloud Box:/ }).press('ArrowRight')
  await expect(page.getByTestId('pie-slice-details')).toContainText('Tiny Add-on: $3.00 / month')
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
