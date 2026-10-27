import { expect, test, type Page } from '@playwright/test'

const CSV = ['Item,Cost,Category', 'Coffee,4.50,Food run', 'Bagel,3.25,Food run'].join('\n')

function todayIso(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

async function gotoTab(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
}

async function loadCsv(page: Page) {
  await page.getByTestId('import-file').setInputFiles({
    name: 'ledger.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(CSV, 'utf8'),
  })
}

test.beforeEach(async ({ page }) => {
  // Each test starts from an empty device store.
  await page.goto('/')
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('FinanceTrackerDB')
      req.onsuccess = () => resolve()
      req.onerror = () => resolve()
      req.onblocked = () => resolve()
    })
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('FINANCE')
})

test('imports a spreadsheet with column overrides and category mapping', async ({ page }) => {
  await gotoTab(page, 'Settings')
  await loadCsv(page)

  // Auto-detected plan maps both rows even though the sheet has no date column.
  await expect(page.getByTestId('mapping-preview')).toContainText('2 of 2 row(s) will import')
  await expect(page.getByTestId('role-amount')).toHaveValue('__auto__')

  // A wrong override is visible before committing…
  await page.getByTestId('role-amount').selectOption('Category')
  await expect(page.getByTestId('mapping-preview')).toContainText('0 of 2 row(s) will import')

  // …and can be corrected without re-uploading the file.
  await page.getByRole('button', { name: /Reset to auto/ }).click()
  await expect(page.getByTestId('mapping-preview')).toContainText('2 of 2 row(s) will import')

  await page.getByTestId('commit-import').click()
  const message = page.getByTestId('import-message')
  await expect(message).toContainText('Imported 2 transaction(s)')
  await expect(message).toContainText('Linked 1 category')

  await gotoTab(page, 'Transactions')
  const body = page.locator('tbody')
  const rows = body.locator('tr')
  await expect(rows).toHaveCount(2)
  await expect(body.getByRole('cell', { name: 'Coffee', exact: true })).toBeVisible()
  // Category column from the sheet became a real category, not Uncategorized.
  await expect(body.getByText('Food run').first()).toBeVisible()
  await expect(body.getByText('Uncategorized')).toHaveCount(0)

  // Blank dates defaulted to today and are editable in place.
  const coffeeDate = body.locator('tr', { hasText: 'Coffee' }).locator('input[type="date"]')
  await expect(coffeeDate).toHaveValue(todayIso())
  await coffeeDate.fill('2026-01-15')

  await page.reload()
  await gotoTab(page, 'Transactions')
  await expect(
    page.locator('tbody').locator('tr', { hasText: 'Coffee' }).locator('input[type="date"]'),
  ).toHaveValue('2026-01-15')
})

test('imported data and the app shell survive going offline', async ({ page, context }) => {
  await gotoTab(page, 'Settings')
  await loadCsv(page)
  await page.getByTestId('commit-import').click()
  await expect(page.getByTestId('import-message')).toContainText('Imported 2 transaction(s)')

  // Let the service worker install and take control of the page.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('FINANCE')
  await expect(page.getByText('offline · local db')).toBeVisible()

  await gotoTab(page, 'Transactions')
  await expect(page.locator('tbody tr')).toHaveCount(2)
  await expect(page.getByRole('cell', { name: 'Bagel', exact: true })).toBeVisible()

  await context.setOffline(false)
})
