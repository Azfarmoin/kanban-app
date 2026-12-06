import type { Card, Column, Person } from '../types/index.ts'
import { locate, moveCard, nextId, patchCard, removeCard, stamp } from './board.ts'

export type State = { cols: Column[]; people: Person[]; past: Column[][] }
export type NewCard = Omit<Card, 'id' | 'doneOn'>
export type Action =
  | { type: 'add'; colId: string; card: NewCard }
  | { type: 'update'; id: string; patch: Partial<Card>; colId?: string }
  | { type: 'delete'; id: string }
  | { type: 'move'; id: string; to: string; index: number }
  | { type: 'retag'; id: string; tag: string }
  | { type: 'dup'; id: string }
  | { type: 'rename'; colId: string; title: string }
  | { type: 'member'; person: Person }
  | { type: 'hydrate'; cols: Column[]; people: Person[] }
  | { type: 'undo' }

const commit = (s: State, cols: Column[]): State => ({
  ...s,
  cols: stamp(cols),
  past: [...s.past, s.cols].slice(-50),
})

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'add':
      return commit(
        s,
        s.cols.map((c) =>
          c.id === a.colId ? { ...c, cards: [...c.cards, { ...a.card, id: nextId(s.cols), doneOn: null }] } : c,
        ),
      )
    case 'update': {
      let cols = patchCard(s.cols, a.id, a.patch)
      const f = locate(cols, a.id)
      if (a.colId && f && cols[f.ci].id !== a.colId) cols = moveCard(cols, a.id, a.colId, Infinity)
      return commit(s, cols)
    }
    case 'delete':
      return commit(s, removeCard(s.cols, a.id))
    case 'move':
      return commit(s, moveCard(s.cols, a.id, a.to, a.index))
    case 'retag':
      return commit(s, patchCard(s.cols, a.id, { tag: a.tag }))
    case 'dup': {
      const f = locate(s.cols, a.id)
      if (!f) return s
      const copy: Card = { ...structuredClone(f.card), id: nextId(s.cols), title: f.card.title + ' (copy)', doneOn: null }
      return commit(
        s,
        s.cols.map((c, i) =>
          i === f.ci ? { ...c, cards: [...c.cards.slice(0, f.i + 1), copy, ...c.cards.slice(f.i + 1)] } : c,
        ),
      )
    }
    case 'rename':
      return commit(s, s.cols.map((c) => (c.id === a.colId ? { ...c, title: a.title } : c)))
    case 'member':
      return { ...s, people: [...s.people, a.person] }
    case 'hydrate':
      return { cols: stamp(a.cols), people: a.people, past: [] }
    case 'undo': {
      const past = [...s.past]
      const cols = past.pop()
      return cols ? { ...s, cols, past } : s
    }
  }
}
