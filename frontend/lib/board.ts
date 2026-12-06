import type { Card, Column, Group } from '../types/index.ts'
import { today } from './dates.ts'

export const DONE = 4
export const TAGS = ['Research', 'Design', 'Engineering', 'Quality', 'Content', 'General']

export const allCards = (cols: Column[]) => cols.flatMap((c) => c.cards)

/** Checklist progress wins over the manual percentage when a checklist exists. */
export const progress = (k: Card) =>
  k.subs?.length ? Math.round((100 * k.subs.filter((s) => s.d).length) / k.subs.length) : k.pct

export function locate(cols: Column[], id: string) {
  for (let ci = 0; ci < cols.length; ci++) {
    const i = cols[ci].cards.findIndex((k) => k.id === id)
    if (i > -1) return { ci, i, card: cols[ci].cards[i] }
  }
  return null
}

/** Records the submission date when a card reaches the last column and clears it when it leaves. */
export function stamp(cols: Column[], now = today()): Column[] {
  return cols.map((c, i) => ({
    ...c,
    cards: c.cards.map((k) =>
      i === DONE ? (k.doneOn ? k : { ...k, doneOn: now }) : k.doneOn ? { ...k, doneOn: null } : k,
    ),
  }))
}

/** One group per category, cards kept in status order. General only appears when used. */
export function groupByTag(cols: Column[]): Group[] {
  const all = allCards(cols)
  return TAGS.filter((t) => t !== 'General' || all.some((k) => k.tag === 'General')).map((t) => ({
    id: 'tag:' + t,
    title: t,
    cards: all.filter((k) => k.tag === t),
  }))
}

export function moveCard(cols: Column[], id: string, to: string, index: number): Column[] {
  const f = locate(cols, id)
  if (!f) return cols
  return cols
    .map((c) => ({ ...c, cards: c.cards.filter((k) => k.id !== id) }))
    .map((c) => {
      if (c.id !== to) return c
      const cards = [...c.cards]
      cards.splice(Math.min(index, cards.length), 0, f.card)
      return { ...c, cards }
    })
}

export const patchCard = (cols: Column[], id: string, patch: Partial<Card>): Column[] =>
  cols.map((c) => ({ ...c, cards: c.cards.map((k) => (k.id === id ? { ...k, ...patch } : k)) }))

export const removeCard = (cols: Column[], id: string): Column[] =>
  cols.map((c) => ({ ...c, cards: c.cards.filter((k) => k.id !== id) }))

export const nextId = (cols: Column[]) => 'c' + (Math.max(99, ...allCards(cols).map((k) => +k.id.slice(1))) + 1)
