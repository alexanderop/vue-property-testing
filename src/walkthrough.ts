import checks from './checks.ts?raw'
import generator from './generate.ts?raw'
import properties from './properties.ts?raw'
import browser from '../e2e/lab.spec.ts?raw'
import bombadil from '../bombadil/lock.ts?raw'
import model from '../tests/model.test.ts?raw'
import { visible, type Bug, type Rows } from './todos'
import type { Step } from './properties'

const guides = {
  index: {
    fn: 'onlyClickedChanged',
    point:
      'One checkmark can move the counter in the right direction and still land on the wrong task. Compare the changed ID with the ID the user picked.',
    choices: 'Switch filters, toggle any visible todo or undo an edit.',
    browser: 'a count check',
    why: 'Playwright clicks the real checkbox in the filtered list. It checks which row disappears when Vue applies the fix.',
  },
  twins: {
    fn: 'onlyTargetRemoved',
    point:
      'Give two tasks the same name. The test removes the requested ID from its own copy and compares every surviving row with the app.',
    choices: 'Add another Pack camera, delete a visible todo or undo a deletion.',
    browser: 'deleting a duplicate',
    why: 'The two Pack camera rows have different priorities. Playwright deletes the first one and checks that the high-priority twin survived.',
  },
  lock: {
    fn: 'respectsLock',
    point:
      'Locking an already open menu is different from opening a locked menu. The test reads the lock just before the choice and checks that every row stayed the same.',
    choices:
      'Open or close a menu, toggle the lock or attempt a priority change through an open menu.',
    browser: 'a locked dropdown',
    why: 'Playwright checks a specific order of clicks, including that the open menu disables its options and lets you edit again after unlocking.',
  },
  sync: {
    fn: 'saveKeptEdits',
    point:
      'Start and finish are two separate actions. This lets a test slip an edit between them without waiting for a real network. Finishing the save should leave the current list alone.',
    choices: 'Start or finish a save, toggle a todo or undo an edit.',
    browser: 'a late response',
    why: 'Playwright puts a checkbox click between the two save buttons and reads its checked state after the response arrives.',
  },
  undo: {
    fn: 'reloadKeptList',
    point:
      'Undo can look right while the saved copy is wrong. Compare the screen just before and after a reload from the demo’s in-memory storage.',
    choices: 'Toggle a todo, undo a change or reload the saved list.',
    browser: 'restoring an edit',
    why: 'Playwright adds a fresh item and completes it. After undo and reload the checkbox must still be empty.',
  },
} satisfies Record<
  Bug,
  { fn: string; point: string; choices: string; browser: string; why: string }
>
export { guides }

// Keep snippets coupled to their executable sources. Top-level declarations
// begin at column zero and end at the next unindented closing brace.
function excerpt(text: string, start: string, end = '}') {
  const lines = text.split(/\r?\n/)
  const from = lines.findIndex((line) => line.startsWith(start))
  const to = lines.findIndex((line, i) => i > from && line === end)
  if (from < 0 || to < 0) throw new Error('Missing test excerpt: ' + start)
  return lines.slice(from, to + 1).join('\n')
}
export const examples = {
  rule: (bug: Bug) => excerpt(checks, 'export function ' + guides[bug].fn + '('),
  helper: excerpt(checks, 'export function same('),
  run: excerpt(generator, 'export function runChecks('),
  property: excerpt(generator, '  const result = fc.check(', '  )').replace(/^  /gm, ''),
  generate: excerpt(generator, 'export function journeys('),
  choices: excerpt(generator, 'function choices('),
  trace:
    excerpt(properties, 'export function trace(') +
    '\n\n' +
    excerpt(properties, 'export function takeStep('),
  playwright: (bug: Bug) => excerpt(browser, "test('" + guides[bug].browser, '})'),
  bombadil: excerpt(bombadil, 'export const lockedPriorityIsStable', ')'),
  fullBombadil: bombadil.trim(),
  model: model.trim(),
}

const ids = (rows: Rows) => rows.map((r) => '#' + r.id).join(', ') || 'none'
const done = (rows: Rows) => ids(rows.filter((r) => r.done))
export function comparison({ before, after, action }: Step) {
  const old = before.rows
  const rows = after.rows
  switch (action.type) {
    case 'check': {
      const changed = old.filter((row, i) => row.done !== rows[i]?.done)
      return {
        measure: 'Changed IDs',
        before: 'Completed: ' + done(old),
        expected: '#' + action.id,
        actual: ids(changed),
      }
    }
    case 'remove':
      return {
        measure: 'Remaining IDs',
        before: ids(old),
        expected: ids(old.filter((r) => r.id !== action.id)),
        actual: ids(rows),
      }
    case 'choose': {
      const prior = old.find((r) => r.id === before.menu)?.priority
      return {
        measure: 'Priority of #' + before.menu,
        before: prior + (before.locked ? ' · locked' : ' · unlocked'),
        expected: before.locked ? prior : action.priority,
        actual: rows.find((r) => r.id === before.menu)?.priority,
      }
    }
    case 'finish':
    case 'reload':
      return {
        measure: 'Completed IDs',
        before: done(old),
        expected: done(old),
        actual: done(rows),
      }
    case 'filter':
      return {
        note:
          'Visible IDs changed from ' +
          ids(visible(before)) +
          ' to ' +
          ids(visible(after)) +
          '. The full list still contains ' +
          ids(rows) +
          '.',
      }
    case 'lock':
      return {
        note:
          (after.locked ? 'Editing is now locked. ' : 'Editing is enabled. ') +
          (after.menu === null
            ? 'No menu is open.'
            : 'The menu for #' + after.menu + ' is still open.'),
      }
    case 'start':
      return {
        note:
          'Save started. Completed IDs in the outgoing snapshot: ' +
          done(old) +
          '. You can still edit the list.',
      }
    case 'undo':
      return {
        note:
          'Completed IDs on screen: ' +
          done(rows) +
          '. In the saved copy: ' +
          done(after.saved) +
          '. Reload reads the saved copy.',
      }
    case 'add':
      return {
        note:
          'The new task has ID #' +
          rows.at(-1)?.id +
          '. The list now has ' +
          rows.length +
          ' items.',
      }
    case 'open':
    case 'dismiss':
      return {
        note:
          after.menu === null
            ? 'The menu is closed.'
            : 'The menu for #' + after.menu + ' is open. The list is still editable.',
      }
  }
}
