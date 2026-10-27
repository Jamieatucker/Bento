import { expect, test, type Page } from '@playwright/test'

async function gotoTab(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
}

test.beforeEach(async ({ page }) => {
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

test('plans a trip timeline and in-range transactions fill the progress bar', async ({ page }) => {
  await gotoTab(page, 'Trip Budgets')

  await expect(page.getByRole('heading', { name: 'Trip planner' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Budget Timeline' })).toBeVisible()
  await expect(page.getByText('Budget Envelope')).toHaveCount(0)
  await expect(page.getByLabel('Category', { exact: true })).toHaveCount(0)
  await expect(page.getByLabel('Period', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Planned Expenses', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Planned trip spend')).toHaveCount(0)
  await expect(page.getByLabel('Start date').first()).toBeVisible()
  await expect(page.getByLabel('End date').first()).toBeVisible()

  await page.getByLabel('Trip name').fill('Hawaii')
  await page.getByLabel('Money I have').fill('1000')
  await page.getByLabel('Amount for Rideshare').fill('80')
  await page.getByLabel('Amount for Food').fill('120')
  await page.getByRole('button', { name: 'Save as budget timeline' }).click()

  const timeline = page.getByTestId('trip-timeline-Hawaii')
  await expect(timeline).toBeVisible()
  await expect(timeline).toContainText('$200.00 / $1,000.00')
  await expect(timeline.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20')
  await expect(page.getByRole('img', { name: /Hawaii Planned Expenses/ })).toBeVisible()

  await timeline.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Amount for Lodging').fill('300')
  await page.getByRole('button', { name: 'Save timeline changes' }).click()
  await expect(timeline).toContainText('$500.00 / $1,000.00')
  await expect(timeline).toContainText('Planned Expenses $500.00 + logged transactions $0.00')
  await expect(timeline.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')

  await gotoTab(page, 'Transactions')
  await page.getByLabel('Description').fill('Airport Uber')
  await page.getByLabel('Amount').fill('40')
  await page.getByRole('button', { name: 'Commit transaction' }).click()
  await expect(page.getByTestId('trip-toast')).toContainText(
    'Hawaii — this transaction is in that trip timeline.',
  )
  await expect(page.getByRole('cell', { name: 'Airport Uber', exact: true })).toBeVisible()

  await gotoTab(page, 'Trip Budgets')
  const after = page.getByTestId('trip-timeline-Hawaii')
  await expect(after).toContainText('$540.00 / $1,000.00')
  await expect(after).toContainText('Planned Expenses $500.00 + logged transactions $40.00')
  await expect(after.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '54')
})
