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
  await expect(page.getByRole('heading', { level: 1 })).toContainText('FINANCE')
})

test('Your Money lives on Command with Allowance Breakdown and one Spendable box', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Your Money' })).toBeVisible()

  await page.getByLabel('Current money total in dollars').fill('700')
  await page.getByLabel('Number of weeks, months, or years').fill('1')
  await page.getByLabel('Weeks, months, or years').selectOption('weeks')

  const allowance = page.getByTestId('allowance-breakdown')
  await expect(allowance).toContainText('Allowance Breakdown')
  await expect(allowance).toContainText(/^Allowance Breakdown\$700\.00 each week/)
  await expect(allowance).toContainText('$100.00 per day')
  await expect(page.getByText('Weekly allowance')).toHaveCount(0)
  await expect(page.getByText('Status', { exact: true })).toHaveCount(0)

  await page.getByLabel('Weeks, months, or years').selectOption('months')
  await expect(allowance).toContainText(/each month/)
  await expect(allowance).toContainText(/per day · .* per week/)

  const spendable = page.getByTestId('spendable-summary')
  await expect(spendable).toContainText('Spendable over 1 month')
  await expect(spendable).toContainText('$700.00 after trip timelines and subscriptions')
  await expect(spendable).not.toContainText('Overcommitted')

  await page.getByRole('button', { name: 'Trip Budgets', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your Money' })).toHaveCount(0)
  await page.getByLabel('Trip name').fill('Overbooked')
  await page.getByLabel('Trip limit').fill('1000')
  await page.getByRole('button', { name: 'Save as budget timeline' }).click()
  await expect(page.getByTestId('trip-timeline-Overbooked')).toBeVisible()

  await page.getByRole('button', { name: 'Command', exact: true }).click()
  await expect(spendable).toContainText('-$300.00 after trip timelines and subscriptions')
  await expect(spendable).toContainText(
    'Overcommitted by $300.00. Raise cash or lower trip timelines. Nothing left over after 1 month.',
  )
})
