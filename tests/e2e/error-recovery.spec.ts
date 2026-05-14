import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('one-shot document failure is recoverable via retry', async ({ page }) => {
  await page.goto('/#/verify?seed=fail-once')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()

  // First attempt fails → inline error appears
  await expect(page.getByRole('alert').getByText('Upload failed', { exact: true })).toBeVisible({ timeout: 10_000 })

  // Click Retry → succeeds
  await page.getByRole('button', { name: 'Retry' }).click()

  // We should advance to the selfie step
  await expect(page.getByRole('button', { name: 'Capture' })).toBeVisible({ timeout: 10_000 })
})
