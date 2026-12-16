import { expect, test } from '@playwright/test'

test('skip link stays off the phone tray and out of the status-bar band', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bento')

  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveCount(0)

  const header = page.locator('header').filter({ has: page.getByRole('heading', { level: 1 }) })
  const headerBox = await header.boundingBox()
  expect(headerBox).toBeTruthy()
  expect(headerBox!.y).toBeGreaterThanOrEqual(16)

  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(overflowX).toBe(false)
})

test('desktop keyboard users can skip to main content', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bento')

  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeVisible()
  await expect(skip).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
})
