import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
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
})

test('Digest tab, Your Money copy, bento logo, and bento-backup filename', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Primary' })
  await expect(nav.getByRole('button', { name: 'Digest', exact: true })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Command', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Digest' })).toBeVisible()

  await page.getByLabel('Current money total in dollars').fill('700')
  await page.getByLabel('Number of weeks, months, or years').fill('1')
  await page.getByLabel('Weeks, months, or years', { exact: true }).selectOption('weeks')
  await expect(page.getByTestId('allowance-breakdown')).toContainText('$700.00 available each week')
  await expect(page.getByTestId('spendable-summary')).toContainText('$700.00 leftover after expenses')

  const headerIcon = page.locator('header img')
  await expect(headerIcon).toBeVisible()
  await expect(headerIcon).toHaveAttribute('width', '44')

  const faviconHref = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href')
  expect(faviconHref).toBeTruthy()
  const favicon = await page.request.get(faviconHref!)
  expect(favicon.ok()).toBe(true)
  const svg = await favicon.text()
  expect(svg).toContain('Japanese bento box')
  expect(svg).toContain('#C44536')

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download backup .json' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^bento-backup-\d{4}-\d{2}-\d{2}\.json$/)
})
