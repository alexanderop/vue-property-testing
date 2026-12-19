import * as fc from 'fast-check'
import {
  filters,
  initial,
  priorities,
  update,
  visible,
  type Action,
  type Bug,
  type Mode,
  type State,
} from './todos'
import { trace } from './properties'

// Generate choices independently. Re-evaluate the available actions after each
// step so a shrunk case can never click a row that was filtered out or deleted.
function choices(s: State, bug: Bug): Action[] {
  const actions: Action[] = []
  const rows = visible(s)
  if (bug === 'lock') {
    actions.push({ type: 'lock' })
    if (s.menu !== null) {
      for (const priority of priorities) actions.push({ type: 'choose', priority })
    }
    if (!s.locked) for (const row of rows) actions.push({ type: 'open', id: row.id })
    return actions
  }
  if (bug === 'index') {
    for (const filter of filters) if (filter !== s.filter) actions.push({ type: 'filter', filter })
  }
  if (bug === 'sync') actions.push({ type: s.pending ? 'finish' : 'start' })
  if (bug === 'undo') actions.push({ type: 'reload' })
  if (s.history.length) actions.push({ type: 'undo' })
  for (const row of rows) actions.push({ type: bug === 'twins' ? 'remove' : 'check', id: row.id })
  if (bug === 'twins') actions.push({ type: 'add', title: 'Pack camera' })
  return actions
}

export function journeys(bug: Bug) {
  return fc.array(fc.nat(119), { minLength: 1, maxLength: 20 }).map((numbers) => {
    let state = initial(bug)
    return numbers.map((n) => {
      const allowed = choices(state, bug)
      const action = allowed[n % allowed.length]!
      state = update(state, action, 'fixed')
      return action
    })
  })
}

export function runChecks(bug: Bug, mode: Mode, seed: number) {
  const cases: Action[][] = []
  let original: string[] = []
  // Keep the search separate from the shrinking attempts.
  function record(actions: Action[], run: ReturnType<typeof trace>) {
    if (original.length) return
    cases.push(actions)
    if (run.failed) original = run.steps.map((step) => step.label)
  }

  const result = fc.check(
    fc.property(journeys(bug), (actions) => {
      const run = trace(bug, mode, actions)
      record(actions, run)
      return !run.failed
    }),
    { seed, numRuns: 100 },
  )
  return {
    seed: result.seed,
    runs: result.numRuns,
    shrinks: result.numShrinks,
    original,
    cases,
    failure: result.counterexample?.[0] ?? null,
  }
}
