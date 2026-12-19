import { it, expect, describe } from 'vitest'
import * as fc from 'fast-check'
import { bugs, lessons } from '../src/scenarios'
import { trace } from '../src/properties'
import { initial, update } from '../src/todos'
import { journeys, runChecks } from '../src/generate'

describe('The same property should kill the mutant and accept the fix', () => {
  for (const bug of bugs) {
    it(bug, () => {
      expect(trace(bug, bug, lessons[bug].example).failed).toBe(true)
      const result = runChecks(bug, bug, 42)
      expect(result.failure).not.toBeNull()
      expect(trace(bug, bug, result.failure!).failed).toBe(true)
      expect(trace(bug, 'fixed', result.failure!).failed).toBe(false)
      fc.assert(
        fc.property(journeys(bug), (actions) => !trace(bug, 'fixed', actions).failed),
        { numRuns: 1000 },
      )
    })
  }
})

it('counts alone can miss a toggle on the wrong row', () => {
  const before = initial('index')
  const { state, failed } = trace('index', 'index', [
    { type: 'filter', filter: 'Active' },
    { type: 'check', id: 3 },
  ])
  expect(state.rows.filter((r) => r.done)).toHaveLength(
    before.rows.filter((r) => r.done).length + 1,
  )
  expect(failed).toBe(true)
})

it('only the requested ID disappears, even with repeated titles', () => {
  fc.assert(
    fc.property(
      fc.array(fc.constantFrom('Map', 'Bag', 'Book'), { minLength: 1 }),
      fc.nat(),
      (titles, index) => {
        const rows = titles.map((title, id) => ({
          id,
          title,
          done: false,
          priority: 'Low' as const,
        }))
        const i = index % rows.length
        const after = update({ ...initial('twins'), rows }, { type: 'remove', id: i }, 'fixed')
        expect(after.rows).toEqual(rows.toSpliced(i, 1))
      },
    ),
  )
})
