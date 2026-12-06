import { test, expect, type Page } from '@playwright/test'

// These flows run against a real signed-in account. Provide the credentials of a
// dedicated test user (whose board starts from the seeded 12 cards) and apply the
// Supabase migration first. Without them the suite is skipped.
const EMAIL = process.env.E2E_EMAIL
const PASSWORD = process.env.E2E_PASSWORD

const e2e = EMAIL && PASSWORD ? test : test.skip

const open = async (page: Page) => {
  await page.goto('/')
  if (await page.locator('.auth').count()) {
    await page.getByLabel('Email').fill(EMAIL!)
    await page.locator('#auth-password').fill(PASSWORD!)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  }
  await expect(page.locator('.col')).toHaveCount(5)
}

e2e('board loads with five columns and realistic cards', async ({ page }) => {
  await open(page)
  await expect(page.locator('.card')).toHaveCount(12)
  await expect(page.locator('h1')).toContainText('Sprint fourteen')
})

e2e('quick add creates a card in the chosen column', async ({ page }) => {
  await open(page)
  await page.locator('.addrow').nth(1).click()
  await page.keyboard.type('Write launch plan')
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-col=k2] .card', { hasText: 'Write launch plan' })).toHaveCount(1)
})

e2e('delete shows an undo toast and undo restores the card', async ({ page }) => {
  await open(page)
  await page.locator('[data-id=c105]').click()
  await page.locator('#det [data-a=del]').click()
  await expect(page.locator('.card')).toHaveCount(11)
  await page.locator('.toast button').click()
  await expect(page.locator('.card')).toHaveCount(12)
})

e2e('rename a column with Enter, cancel with Escape', async ({ page }) => {
  await open(page)
  await page.locator('.ct').first().click()
  await page.keyboard.press('Control+a')
  await page.keyboard.type('Ideas')
  await page.keyboard.press('Enter')
  await expect(page.locator('.ct').first()).toHaveText('Ideas')
  await page.locator('.ct').nth(1).click()
  await page.keyboard.type('Nope')
  await page.keyboard.press('Escape')
  await expect(page.locator('.ct').nth(1)).toHaveText('Ready')
})

e2e('drag a card to another column', async ({ page }) => {
  await open(page)
  const card = page.locator('[data-col=k1] .card').first()
  const id = await card.getAttribute('data-id')
  const from = (await card.boundingBox())!
  const to = (await page.locator('[data-list=k4]').boundingBox())!
  await page.mouse.move(from.x + 60, from.y + 40)
  await page.mouse.down()
  await page.mouse.move(from.x + 80, from.y + 50, { steps: 3 })
  await page.mouse.move(to.x + 100, to.y + 60, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator(`[data-col=k4] [data-id=${id}]`)).toHaveCount(1)
})

e2e('theme switch and category view', async ({ page }) => {
  await open(page)
  await page.locator('#theme button').nth(1).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('#view button').nth(1).click()
  await expect(page.locator('.col .ct').first()).toHaveText('Research')
})

e2e('past sprints are read only', async ({ page }) => {
  await open(page)
  await page.locator('#spall').click()
  await page.locator('.sp-r').nth(2).click()
  await expect(page.locator('body')).toHaveClass(/ro/)
  await expect(page.locator('.addrow')).toHaveCount(0)
})

e2e('layout does not overflow on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
