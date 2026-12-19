export type Bug = 'index' | 'twins' | 'lock' | 'sync' | 'undo'
export type Mode = Bug | 'fixed'
export const filters = ['All', 'Active', 'Done'] as const
export const priorities = ['Low', 'Medium', 'High'] as const
export type Filter = (typeof filters)[number]
export type Priority = (typeof priorities)[number]
export type Todo = Readonly<{ id: number; title: string; done: boolean; priority: Priority }>
export type Rows = readonly Todo[]
export type State = Readonly<{
  rows: Rows
  saved: Rows
  pending: Rows | null
  history: readonly Rows[]
  nextId: number
  filter: Filter
  menu: number | null
  locked: boolean
}>
export type Action =
  | { type: 'add'; title: string }
  | { type: 'filter'; filter: Filter }
  | { type: 'check' | 'remove' | 'open'; id: number }
  | { type: 'choose'; priority: Priority }
  | { type: 'lock' | 'start' | 'finish' | 'undo' | 'reload' | 'dismiss' }

export function initial(bug: Bug): State {
  const rows: Rows = [
    { id: 1, title: 'Book train tickets', done: true, priority: 'High' },
    { id: 2, title: 'Pack camera', done: false, priority: 'Medium' },
    { id: 3, title: 'Download offline maps', done: false, priority: 'Low' },
    {
      id: 4,
      title: bug === 'twins' ? 'Pack camera' : 'Charge headphones',
      done: false,
      priority: 'High',
    },
  ]
  return {
    rows,
    saved: rows,
    history: [],
    nextId: 5,
    filter: 'All',
    locked: false,
    pending: null,
    menu: null,
  }
}

export function visible({ rows, filter }: State): Rows {
  if (filter === 'All') return rows
  return rows.filter((r) => (filter === 'Done' ? r.done : !r.done))
}

// Each mutation is isolated. The fixed path is also the ordinary app implementation.
export function update(s: State, a: Action, mode: Mode): State {
  const commit = (rows: Rows): State => ({
    ...s,
    rows,
    saved: rows,
    menu: null,
    history: [...s.history.slice(-49), s.rows],
  })
  switch (a.type) {
    case 'filter':
      return { ...s, filter: a.filter, menu: null }
    case 'dismiss':
      return { ...s, menu: null }
    case 'lock':
      return { ...s, locked: !s.locked }
    case 'start':
      return s.pending ? s : { ...s, pending: s.rows }
    case 'finish': {
      if (!s.pending) return s
      // An acknowledgement of an older save shouldn't replace current edits.
      const rows = mode === 'sync' ? s.pending : s.rows
      return { ...s, pending: null, rows, saved: rows, menu: null }
    }
    case 'reload':
      return { ...s, rows: s.saved, history: [], pending: null, menu: null, filter: 'All' }
    case 'choose': {
      if (s.menu === null || (s.locked && mode !== 'lock')) return s
      return commit(
        s.rows.map((row) => (row.id === s.menu ? { ...row, priority: a.priority } : row)),
      )
    }
  }
  if (s.locked) return s
  switch (a.type) {
    case 'undo': {
      const previous = s.history.at(-1)
      if (!previous) return s
      return {
        ...s,
        rows: previous,
        saved: mode === 'undo' ? s.saved : previous,
        history: s.history.slice(0, -1),
        menu: null,
      }
    }
    case 'add': {
      const title = a.title.trim()
      if (!title) return s
      return {
        ...commit([...s.rows, { id: s.nextId, title, done: false, priority: 'Medium' }]),
        nextId: s.nextId + 1,
      }
    }
    case 'open':
      return { ...s, menu: s.menu === a.id ? null : a.id }
    case 'remove': {
      const target = s.rows.find((r) => r.id === a.id)
      return commit(
        s.rows.filter((row) => (mode === 'twins' ? row.title !== target?.title : row.id !== a.id)),
      )
    }
    case 'check': {
      const index = visible(s).findIndex((r) => r.id === a.id)
      const id = mode === 'index' ? s.rows[index]?.id : a.id
      return commit(s.rows.map((row) => (row.id === id ? { ...row, done: !row.done } : row)))
    }
  }
}
