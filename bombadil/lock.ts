import { always, next, now } from '@antithesishq/bombadil'
import { actions, extract, registerCustomAction } from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

// Observe the rendered labels, independently of the TypeScript reducer.
const locked = extract(
  ({ document }) => document.querySelector('[data-lock]')?.getAttribute('aria-pressed') === 'true',
)
const priorities = extract(({ document }) =>
  Array.from(document.querySelectorAll('[data-open]'), (button) => button.textContent?.trim()).join(
    '|',
  ),
)

export const lockedPriorityIsStable = always(
  now(() => {
    const before = priorities.current
    if (!locked.current) return true
    return next(() => priorities.current === before)
  }),
)

// Explore only the list controls. Avoid the lab's own test runner and outbound links.
const choices = extract(({ document }) =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-open], [data-lock], [data-choose]'),
  )
    .filter((button) => !button.disabled)
    .map((button) => {
      if (button.hasAttribute('data-lock')) return '[data-lock]'
      if (button.dataset.choose) return '[data-choose="' + button.dataset.choose + '"]'
      const id = button.closest<HTMLElement>('[data-row]')?.dataset.row
      return '[data-row="' + id + '"] [data-open]'
    }),
)
const click = registerCustomAction('clickControl', async (document, _window, selector: string) => {
  document.querySelector<HTMLButtonElement>(selector)?.click()
})
export const interactions = actions(() => choices.current.map((selector) => click(selector)))
