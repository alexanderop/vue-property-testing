import { expect, it } from 'vitest'
import { render } from 'vitest-browser-vue'
import App from '../src/App.vue'

it('displays the same filtered click with both handlers', async () => {
  const view = await render(App)
  const button = (name: string) => view.getByRole('button', { name, exact: true })
  const checkbox = (name: string) => view.getByRole('checkbox', { name })
  await button('Active').click()
  await checkbox('Pack camera').click()
  await expect.element(checkbox('Book train tickets')).not.toBeChecked()
  await expect.element(checkbox('Pack camera')).not.toBeChecked()
  await button('Fixed').click()
  await expect.element(view.getByText('Example passed')).toBeVisible()
  await expect.element(checkbox('Pack camera')).not.toBeInTheDocument()
  await button('All').click()
  await expect.element(checkbox('Book train tickets')).toBeChecked()
  await expect.element(checkbox('Pack camera')).toBeChecked()
  await expect.element(checkbox('Download offline maps')).not.toBeChecked()
})
