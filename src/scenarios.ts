import type { Action, Bug, State } from './todos'

type Lesson = {
  title: string
  rule: string
  hint: string
  example: Action[]
  explanation: string
  broken: string
  fixed: string
}
export const lessons: Record<Bug, Lesson> = {
  index: {
    title: 'Wrong checkbox',
    rule: 'Only the todo you click should change.',
    hint: 'Switch to Active, then check Pack camera.',
    example: [
      { type: 'filter', filter: 'Active' },
      { type: 'check', id: 2 },
    ],
    explanation:
      'Filtering changes positions. The first active row is Pack camera, but the first row in the full list is Book train tickets. Pass the stable ID from the clicked row.',
    broken: 'const id = rows[visibleIndex]?.id',
    fixed: 'const id = clicked.id',
  },
  twins: {
    title: 'Duplicate titles',
    rule: 'Deleting one todo must leave every other todo intact.',
    hint: 'Delete either of the two Pack camera rows.',
    example: [{ type: 'remove', id: 2 }],
    explanation:
      'Two todos can share a title. Comparing titles removes both, even when the user clicked just one trash icon. Compare their unique IDs.',
    broken: 'rows.filter(r => r.title !== clicked.title)',
    fixed: 'rows.filter(r => r.id !== clicked.id)',
  },
  lock: {
    title: 'Locked menu',
    rule: 'A locked list must reject priority changes.',
    hint: 'Open a priority menu, lock the list, then pick a different priority.',
    example: [{ type: 'open', id: 2 }, { type: 'lock' }, { type: 'choose', priority: 'High' }],
    explanation:
      'Disabling the trigger leaves an already open menu on screen. Check the current lock again when committing a choice. Try locking the list before opening a menu to see why a simple test can miss this.',
    broken: 'if (menuOpen) save(priority)',
    fixed: 'if (menuOpen && !locked) save(priority)',
  },
  sync: {
    title: 'Stale save',
    rule: 'An old save response must keep newer edits.',
    hint: 'Start a save, check a todo, then finish the save.',
    example: [{ type: 'start' }, { type: 'check', id: 2 }, { type: 'finish' }],
    explanation:
      'Start save takes a snapshot. Finish save delivers its response. Treat it as an acknowledgement instead of writing the old snapshot over newer work. The two buttons control the timing without a network or a timer.',
    broken: 'return { rows: response.rows, pending: null }',
    fixed: 'return { rows: current.rows, pending: null }',
  },
  undo: {
    title: 'Lost undo',
    rule: 'Reloading must preserve the list you just restored.',
    hint: 'Check a todo, undo the change, then reload the saved list.',
    example: [{ type: 'check', id: 2 }, { type: 'undo' }, { type: 'reload' }],
    explanation:
      'Undo restores the screen but leaves the saved copy behind. Update both. Reload reads that copy from memory and clears history. Refreshing this whole page starts a new lab.',
    broken: 'return { rows: previous, saved: current }',
    fixed: 'return { rows: previous, saved: previous }',
  },
}
export const bugs = Object.keys(lessons) as Bug[]
export function describe(s: State, a: Action): string {
  const title = (id: number) => s.rows.find((r) => r.id === id)?.title + ' (#' + id + ')'
  switch (a.type) {
    case 'add':
      return 'Add ' + a.title
    case 'check':
      return 'Toggle ' + title(a.id)
    case 'remove':
      return 'Delete ' + title(a.id)
    case 'filter':
      return 'Show ' + a.filter
    case 'open':
      return (s.menu === a.id ? 'Close priority for ' : 'Open priority for ') + title(a.id)
    case 'choose':
      return 'Choose ' + a.priority
    case 'lock':
      return s.locked ? 'Unlock list' : 'Lock list'
    case 'start':
      return 'Start save'
    case 'finish':
      return 'Finish save'
    case 'undo':
      return 'Undo'
    case 'reload':
      return 'Reload saved list'
    case 'dismiss':
      return 'Close menu'
  }
}
