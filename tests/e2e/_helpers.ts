import type { Page } from '@playwright/test'

export async function uploadFakeImage(page: Page) {
  const buffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=',
    'base64',
  )
  await page.getByLabel('Upload ID document').setInputFiles({ name: 'id.png', mimeType: 'image/png', buffer })
}
