import { initial, update, type Action, type Bug, type Mode, type State } from './todos'
import { describe } from './scenarios'
import {
  onlyClickedChanged,
  onlyTargetRemoved,
  respectsLock,
  saveKeptEdits,
  reloadKeptList,
  same,
} from './checks'

// Check two snapshots. Never ask the handler which row it meant to change.
export function violation(before: State, action: Action, after: State): string | null {
  const old = before.rows,
    rows = after.rows
  switch (action.type) {
    case 'check': {
      if (onlyClickedChanged(old, rows, action.id)) break
      const changed = old.filter((r, i) => rows[i]?.done !== r.done)
      if (changed.length !== 1 || changed[0]?.id !== action.id) {
        const target = old.find((r) => r.id === action.id)
        return (
          'Clicked ' + target?.title + ', but ' + (changed[0]?.title ?? 'nothing') + ' changed.'
        )
      }
      return 'Another field changed with the checkbox.'
    }
    case 'remove':
      if (!onlyTargetRemoved(old, rows, action.id))
        return 'Deleted ' + (old.length - rows.length) + ' rows with one click.'
      break
    case 'choose':
      if (!respectsLock(before, after))
        return 'Priority changed to ' + action.priority + ' while locked.'
      break
    case 'finish':
      if (!saveKeptEdits(before, after)) return 'The old response overwrote a newer edit.'
      break
    case 'reload':
      if (!reloadKeptList(before, after)) return 'Reload brought back an edit you undid.'
      break
    case 'filter':
      if (!same(old, rows)) return 'Filtering changed the underlying list.'
  }
  return null
}

export function takeStep(before: State, action: Action, mode: Mode) {
  const after = update(before, action, mode)
  const error = violation(before, action, after)
  return { action, label: describe(before, action), error, before, after }
}

export type Step = ReturnType<typeof takeStep>

export function trace(bug: Bug, mode: Mode, actions: Action[]) {
  let state = initial(bug)
  const steps: Step[] = []
  for (const action of actions) {
    const step = takeStep(state, action, mode)
    steps.push(step)
    state = step.after
    if (step.error) break
  }
  return { steps, state, failed: Boolean(steps.at(-1)?.error) }
}
