import { expect, test } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('inspect the changed ID and retry the same actions with the fix', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'See the test' }).click()
  const guide = page.getByRole('region', { name: 'Inside the test' })
  await expect(guide).toContainText('onlyClickedChanged')
  await expect(guide.getByRole('definition')).toHaveText(['#2', '#1'])
  await guide.getByRole('button', { name: 'Previous step' }).click()
  await expect(guide).toContainText('Show Active')
  await guide.getByRole('button', { name: 'Next step' }).click()
  await guide.getByRole('button', { name: 'Retry with the fix' }).click()
  await expect(page.getByRole('status')).toContainText('Example passed')
  await expect(guide.getByRole('definition')).toHaveText(['#2', '#2'])
  await guide.getByRole('button', { name: 'Retry with the bug' }).click()
  await expect(guide).toContainText('Actual · Failed')
})

test('inspect a generated sequence, the reduced failure and all passing cases', async ({
  page,
}) => {
  await page.goto('./?bug=lock')
  const guide = page.getByRole('region', { name: 'Inside the test' })
  const generate = guide.getByRole('button', { name: 'Generate up to 100 cases' })
  const picker = guide.getByRole('combobox')
  await guide.getByRole('button', { name: /Generate cases/ }).click()
  await generate.click()
  await expect(guide).toContainText('fc.property')
  await expect(picker.locator('option:checked')).toContainText('After shrinking')
  await picker.selectOption({ index: 1 })
  await expect(picker.locator('option:checked')).toContainText('Passed')
  await picker.selectOption({ index: 0 })
  await guide.getByRole('button', { name: 'Step through this case' }).click()
  await expect(guide).toContainText('Open priority')
  await guide.getByRole('button', { name: 'Next step' }).click()
  await expect(guide).toContainText('Lock list')
  await guide.getByRole('button', { name: 'Next step' }).click()
  await expect(guide).toContainText('Actual · Failed')
  await guide.getByRole('button', { name: 'Retry with the fix' }).click()
  await expect(guide).toContainText('Actual · Passed')
  await guide.getByRole('button', { name: /Generate cases/ }).click()
  await generate.click()
  await expect(picker.locator('option')).toHaveCount(100)
  await picker.selectOption({ index: 99 })
  await guide.getByRole('button', { name: 'Step through this case' }).click()
  await expect(guide).toContainText('Generated case 100')
})

test('shows the corresponding browser source for each example', async ({ page }) => {
  const checks = {
    index: 'a count check',
    twins: 'deleting a duplicate',
    lock: 'a locked dropdown',
    sync: 'a late response',
    undo: 'restoring an edit',
  }
  for (const [bug, name] of Object.entries(checks)) {
    await page.goto('./?bug=' + bug)
    const guide = page.getByRole('region', { name: 'Inside the test' })
    await expect(guide).toContainText('Actual · Failed')
    await guide.getByRole('button', { name: /Browser tests/ }).click()
    await expect(guide.getByLabel('e2e/lab.spec.ts')).toContainText(name)
    await expect(guide).toContainText('lockedPriorityIsStable')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    )
  }
})
