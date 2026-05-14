import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('expired document is rejected', async ({ page }) => {
  await page.goto('/#/verify?seed=expired')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toHaveText('Rejected', { timeout: 10_000 })
})
