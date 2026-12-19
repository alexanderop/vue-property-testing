import { test, expect } from '@playwright/test'
import { bugs, lessons } from '../src/scenarios'

test.use({ reducedMotion: 'reduce' })
for (const bug of bugs) {
  test('discovers and replays ' + bug, async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: new RegExp(lessons[bug].title) }).click()
    const run = page.getByRole('button', { name: 'Run 100 cases' })
    const result = page.getByRole('status')
    await run.click()
    await expect(
      page.getByRole('region', { name: 'Test runner' }).getByText(/Switch to Fixed/),
    ).toBeVisible()
    await expect(result).toContainText('Seed 42')
    await page.getByRole('button', { name: 'Fixed', exact: true }).click()
    await expect(result).toContainText('Example passed')
    await run.click()
    await expect(result).toContainText('100 cases passed')
    await page.getByRole('button', { name: 'Reset list' }).click()
    await expect(result).toContainText('Ready to test')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    )
  })
}
test('a locked dropdown cannot change priority mid-interaction', async ({ page }) => {
  await page.goto('./?bug=lock&mode=fixed')
  const menu = page.getByRole('button', { name: 'Priority for Pack camera, Medium' })
  await menu.click()
  await page.getByRole('button', { name: 'Lock list', exact: true }).click()
  await expect(page.getByRole('button', { name: 'High', exact: true })).toBeDisabled()
  await expect(menu).toBeDisabled()
  await page.getByRole('button', { name: 'Unlock list' }).click()
  await page.getByRole('button', { name: 'High', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Priority for Pack camera, High' })).toBeVisible()
})
test('restoring an edit survives simulated reload', async ({ page }) => {
  await page.goto('./?bug=undo&mode=fixed')
  const item = page.getByRole('checkbox', { name: 'Extra socks' })
  await page.getByRole('textbox', { name: 'New todo' }).fill('Extra socks')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await item.check()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await page.getByRole('button', { name: 'Reload saved list' }).click()
  await expect(item).not.toBeChecked()
})

test('a count check misses the manual failure, then Fixed replays it', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Active', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Pack camera' }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Count changed by one')
  await expect(status).toContainText('Book train tickets changed')
  await page.getByRole('button', { name: 'Fixed', exact: true }).click()
  await expect(status).toContainText('Example passed')
  await expect(page.getByRole('checkbox', { name: 'Pack camera' })).toHaveCount(0)
})

test('deleting a duplicate keeps its twin', async ({ page }) => {
  await page.goto('./?bug=twins&mode=fixed')
  const twins = page.getByRole('checkbox', { name: 'Pack camera' })
  await expect(twins).toHaveCount(2)
  await page.getByRole('button', { name: 'Delete Pack camera' }).first().click()
  await expect(twins).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Priority for Pack camera, High' })).toBeVisible()
})

test('a late response keeps a new edit', async ({ page }) => {
  await page.goto('./?bug=sync&mode=fixed')
  await page.getByRole('button', { name: 'Start save' }).click()
  const camera = page.getByRole('checkbox', { name: 'Pack camera' })
  await camera.check()
  await page.getByRole('button', { name: 'Finish save' }).click()
  await expect(camera).toBeChecked()
})
