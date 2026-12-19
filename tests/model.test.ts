import { expect, it } from 'vitest'
import * as fc from 'fast-check'
import { initial, update, type Action } from '../src/todos'

// A deliberately different representation: a Map of IDs to completion flags.
// Keep the sample small so a failing journey is easy to read and replay.
it('agrees with a reference list after edits, undo and reload', () => {
  const edit = fc.record({
    command: fc.constantFrom('add', 'check', 'remove', 'undo', 'reload'),
    position: fc.nat(30),
  })
  fc.assert(
    fc.property(fc.array(edit, { maxLength: 40 }), (commands) => {
      let actual = initial('undo')
      let model = new Map([
        [1, true],
        [2, false],
        [3, false],
        [4, false],
      ])
      let id = 5
      const history: Map<number, boolean>[] = []
      for (const { command, position } of commands) {
        let action: Action
        if (command === 'reload') {
          history.length = 0
          action = { type: 'reload' }
        } else if (command === 'undo') {
          model = history.pop() ?? model
          action = { type: 'undo' }
        } else if (command === 'add') {
          history.push(new Map(model))
          model.set(id++, false)
          action = { type: 'add', title: 'Map' }
        } else {
          const target = [...model.keys()][position % model.size]
          if (target === undefined) continue
          history.push(new Map(model))
          if (command === 'check') model.set(target, !model.get(target))
          else model.delete(target)
          action = { type: command, id: target }
        }
        actual = update(actual, action, 'fixed')
        expect(actual.rows.map((r) => [r.id, r.done])).toEqual([...model])
      }
    }),
    { numRuns: 500 },
  )
})
