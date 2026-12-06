import type { Card } from '../types/index.ts'
import { diffDays, today } from './dates.ts'

export type Track = { s: '' | 'ok' | 'soon' | 'today' | 'overdue' | 'late' | 'ontime' | 'carry'; n: number }

/** Deadline status of a card. `done` = sits in the last column; `archived` = viewing a past sprint. */
export function track(k: Card, done: boolean, archived = false): Track {
  if (!k.due) return { s: '', n: 0 }
  if (done) {
    const n = k.doneOn ? diffDays(k.doneOn, k.due) : 0
    return n > 0 ? { s: 'late', n } : { s: 'ontime', n: 0 }
  }
  if (archived) return { s: 'carry', n: 0 }
  const d = diffDays(k.due, today())
  return d < 0 ? { s: 'overdue', n: -d } : d === 0 ? { s: 'today', n: 0 } : d <= 2 ? { s: 'soon', n: d } : { s: 'ok', n: d }
}

export const label = (t: Track): string =>
  ({
    late: `Shipped ${t.n} d late`,
    ontime: 'Shipped on time',
    overdue: `${t.n} d late`,
    carry: 'Carried over',
    today: 'Due today',
    soon: `Due in ${t.n} d`,
  } as Record<string, string>)[t.s] ?? ''

export const isLate = (t: Track) => t.s === 'late' || t.s === 'overdue'
