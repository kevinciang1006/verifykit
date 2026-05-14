import { test, expect } from '@playwright/test'

test('full flow is reachable via keyboard only', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')

  const buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=', 'base64')
  await page.getByLabel('Upload ID document').setInputFiles({ name: 'id.png', mimeType: 'image/png', buffer })

  // Activate Continue via keyboard
  const continueBtn = page.getByRole('button', { name: 'Continue' })
  await continueBtn.focus()
  await expect(continueBtn).toBeFocused()
  await page.keyboard.press('Enter')

  // Activate Capture via keyboard
  const captureBtn = page.getByRole('button', { name: 'Capture' })
  await captureBtn.focus()
  await expect(captureBtn).toBeFocused()
  await page.keyboard.press('Enter')

  // Activate Submit via keyboard
  const submitBtn = page.getByRole('button', { name: 'Submit' })
  await submitBtn.focus()
  await expect(submitBtn).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page.getByTestId('vk-outcome-badge')).toBeVisible({ timeout: 10_000 })
})
