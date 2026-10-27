import { expect, test } from '@playwright/test'

const TABS = ['Command', 'Subscriptions', 'Trip Budgets', 'Transactions', 'Settings'] as const

test('primary tab labels stay visible on a phone-sized viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('FINANCE')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  for (const name of TABS) {
    await expect(nav.getByRole('button', { name, exact: true })).toBeVisible()
  }
  await expect(nav.getByRole('button', { name: 'Import', exact: true })).toHaveCount(0)
})
