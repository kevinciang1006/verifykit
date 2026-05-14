import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('happy path produces an approved outcome', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')

  // Document step
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()

  // Selfie step
  await page.getByRole('button', { name: 'Capture' }).click()

  // Address step
  await page.getByRole('button', { name: 'Submit' }).click()

  // Decision step
  const badge = page.getByTestId('vk-outcome-badge')
  await expect(badge).toHaveText('Approved', { timeout: 10_000 })
})
