import { expect, test } from '@playwright/test'

test('la app carga y muestra el título', async ({ page }) => {
  await page.goto('./')
  await expect(page).toHaveTitle('Calendario ISW')
  await expect(page.getByRole('heading', { name: 'Calendario ISW' })).toBeVisible()
})

test('expone el manifest de la PWA', async ({ page }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
})
