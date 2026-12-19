import type { Rows, State } from './todos'

// Compare data, including order. A cloned row can still have exactly the same values.
export function same(a: Rows, b: Rows) {
  return (
    a.length === b.length &&
    a.every((row, i) => {
      const other = b[i]
      return (
        other &&
        row.id === other.id &&
        row.title === other.title &&
        row.done === other.done &&
        row.priority === other.priority
      )
    })
  )
}

export function onlyClickedChanged(before: Rows, after: Rows, clicked: number) {
  const changed = before.filter((row, i) => row.done !== after[i]?.done)
  if (changed.length !== 1 || changed[0]?.id !== clicked) return false

  // Flip the clicked checkbox back. Everything should now match.
  const restored = after.map((row) => (row.id === clicked ? { ...row, done: !row.done } : row))
  return same(before, restored)
}

export function onlyTargetRemoved(before: Rows, after: Rows, id: number) {
  const survivors = before.filter((row) => row.id !== id)
  return same(survivors, after)
}

export function respectsLock(before: State, after: State) {
  if (!before.locked) return true
  return same(before.rows, after.rows)
}

export function saveKeptEdits(before: State, after: State) {
  // A response acknowledges a save. It must leave local edits alone.
  return same(before.rows, after.rows)
}

export function reloadKeptList(before: State, after: State) {
  // The list on screen should survive a reload from storage.
  return same(before.rows, after.rows)
}
