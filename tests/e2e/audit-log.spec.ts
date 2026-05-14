import { test, expect } from '@playwright/test'
import { uploadFakeImage } from './_helpers'

test('audit log records events in the expected order', async ({ page }) => {
  await page.goto('/#/verify?seed=happy')
  await uploadFakeImage(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Capture' }).click()
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByTestId('vk-outcome-badge')).toBeVisible({ timeout: 10_000 })

  const rows = page.getByTestId('audit-log-row')
  const types = await rows.evaluateAll((els) =>
    els.map((el) => el.querySelector('.font-semibold')?.textContent?.trim() ?? ''),
  )

  const order = [
    'session.created',
    'document.uploaded',
    'document.verified',
    'selfie.captured',
    'address.submitted',
    'risk.calculated',
    'decision.rendered',
  ]
  // Verify all expected events appear in order (other events may be interleaved but order must hold)
  let idx = 0
  for (const t of types) {
    if (t === order[idx]) idx++
  }
  expect(idx).toBe(order.length)
})
