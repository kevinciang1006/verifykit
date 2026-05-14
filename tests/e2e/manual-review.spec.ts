import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('low selfie confidence yields manual review', async ({ page }) => {
  await page.goto('/#/verify?seed=low-selfie')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toHaveText('Manual review', { timeout: 10_000 })
})
