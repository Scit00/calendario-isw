import { expect, test } from '@playwright/test'

test('la app carga y ofrece conectar con Google', async ({ page }) => {
  await page.goto('./')
  await expect(page).toHaveTitle('Calendario ISW')
  await expect(page.getByRole('heading', { name: 'Calendario ISW' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Conectar con Google' })).toBeVisible()
})

test('expone el manifest de la PWA', async ({ page }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBeTruthy()
})
