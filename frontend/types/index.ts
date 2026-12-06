export type Person = { id: string; name: string; initials: string; role: string }
export type Sub = { t: string; d: boolean }
export type Comment = { id: string; by: string; t: number; x: string }
export type Priority = 1 | 2 | 3
export type Card = {
  id: string
  title: string
  details: string
  assigneeId: string
  priority: Priority
  due: string
  tag: string
  pct: number
  est: number
  doneOn: string | null
  subs?: Sub[]
  cm?: Comment[]
}
export type Column = { id: string; title: string; cards: Card[] }
export type Group = Column
export type Sprint = { n: number; start: string; end: string; cols: Column[] }
export type SyncState = 'idle' | 'saving' | 'saved' | 'error'
