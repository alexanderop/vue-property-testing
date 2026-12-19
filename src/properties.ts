import { initial, update, type Action, type Bug, type Mode, type Rows, type State } from './todos'
import { describe } from './scenarios'

function same(a: Rows, b: Rows) {
  return (
    a.length === b.length &&
    a.every((r, i) => {
      const other = b[i]
      return (
        other &&
        r.id === other.id &&
        r.title === other.title &&
        r.done === other.done &&
        r.priority === other.priority
      )
    })
  )
}

// Check two snapshots. Never ask the handler which row it meant to change.
export function violation(before: State, action: Action, after: State): string | null {
  const old = before.rows,
    rows = after.rows
  switch (action.type) {
    case 'check': {
      const changed = old.filter((r, i) => rows[i]?.done !== r.done)
      if (changed.length !== 1 || changed[0]?.id !== action.id) {
        const target = old.find((r) => r.id === action.id)
        return (
          'Clicked ' + target?.title + ', but ' + (changed[0]?.title ?? 'nothing') + ' changed.'
        )
      }
      if (
        !same(
          old,
          rows.map((r) => (r.id === action.id ? { ...r, done: !r.done } : r)),
        )
      )
        return 'Another field changed with the checkbox.'
      break
    }
    case 'remove':
      if (
        !same(
          old.filter((r) => r.id !== action.id),
          rows,
        )
      )
        return 'Deleted ' + (old.length - rows.length) + ' rows with one click.'
      break
    case 'choose':
      if (before.locked && !same(old, rows))
        return 'Priority changed to ' + action.priority + ' while locked.'
      break
    case 'finish':
      if (!same(old, rows)) return 'The old response overwrote a newer edit.'
      break
    case 'reload':
      if (!same(old, rows)) return 'Reload brought back an edit you undid.'
      break
    case 'filter':
      if (!same(old, rows)) return 'Filtering changed the underlying list.'
  }
  return null
}

export function trace(bug: Bug, mode: Mode, actions: Action[]) {
  let state = initial(bug)
  const steps: { action: Action; label: string; error: string | null }[] = []
  for (const action of actions) {
    const next = update(state, action, mode)
    const error = violation(state, action, next)
    steps.push({ action, label: describe(state, action), error })
    state = next
    if (error) break
  }
  return { steps, state, failed: Boolean(steps.at(-1)?.error) }
}
