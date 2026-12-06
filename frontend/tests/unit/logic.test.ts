import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reducer, type State } from '../../lib/store.ts'
import { seedColumns, PEOPLE } from '../../lib/seed.ts'
import { DONE, allCards, groupByTag, locate, progress, stamp } from '../../lib/board.ts'
import { track, label, isLate } from '../../lib/track.ts'
import { addDays, today, offset } from '../../lib/dates.ts'
import { makeSprints, sprintStats, CURRENT } from '../../lib/sprints.ts'

const fresh = (): State => ({ cols: stamp(seedColumns()), people: PEOPLE, past: [] })
const newCard = { title: 'Write docs', details: 'Short guide', assigneeId: 'p1', priority: 2 as const, due: offset(3), tag: 'Content', pct: 0, est: 2 }

test('initial board has five columns and realistic cards', () => {
  const s = fresh()
  assert.equal(s.cols.length, 5)
  assert.equal(allCards(s.cols).length, 12)
  assert.ok(allCards(s.cols).every((k) => k.title && k.details && k.assigneeId))
})

test('add creates a card in the chosen column with a unique id', () => {
  const s = reducer(fresh(), { type: 'add', colId: 'k2', card: newCard })
  assert.equal(s.cols[1].cards.at(-1)?.title, 'Write docs')
  assert.equal(new Set(allCards(s.cols).map((k) => k.id)).size, 13)
})

test('delete removes a card and undo brings it back', () => {
  const s0 = fresh()
  const s1 = reducer(s0, { type: 'delete', id: 'c100' })
  assert.equal(locate(s1.cols, 'c100'), null)
  const s2 = reducer(s1, { type: 'undo' })
  assert.ok(locate(s2.cols, 'c100'))
})

test('move reorders within and across columns', () => {
  const s = reducer(fresh(), { type: 'move', id: 'c100', to: 'k3', index: 1 })
  assert.equal(s.cols[2].cards[1].id, 'c100')
  assert.equal(s.cols[0].cards.some((k) => k.id === 'c100'), false)
})

test('rename changes only the title and keeps column order', () => {
  const s = reducer(fresh(), { type: 'rename', colId: 'k1', title: 'Ideas' })
  assert.deepEqual(s.cols.map((c) => c.id), ['k1', 'k2', 'k3', 'k4', 'k5'])
  assert.equal(s.cols[0].title, 'Ideas')
})

test('moving into Shipped records the submission date, moving out clears it', () => {
  const s1 = reducer(fresh(), { type: 'move', id: 'c106', to: 'k5', index: 0 })
  assert.equal(locate(s1.cols, 'c106')?.card.doneOn, today())
  const s2 = reducer(s1, { type: 'move', id: 'c106', to: 'k3', index: 0 })
  assert.equal(locate(s2.cols, 'c106')?.card.doneOn, null)
})

test('late tracking: overdue, today, soon and shipped late', () => {
  const k = { ...newCard, id: 'x', doneOn: null }
  assert.equal(track({ ...k, due: offset(-2) }, false).s, 'overdue')
  assert.equal(label(track({ ...k, due: offset(-2) }, false)), '2 d late')
  assert.equal(track({ ...k, due: offset(0) }, false).s, 'today')
  assert.equal(track({ ...k, due: offset(2) }, false).s, 'soon')
  assert.equal(track({ ...k, due: offset(9) }, false).s, 'ok')
  assert.ok(isLate(track({ ...k, due: offset(-4), doneOn: offset(-2) }, true)))
  assert.equal(track({ ...k, due: offset(-4), doneOn: offset(-6) }, true).s, 'ontime')
  assert.equal(track({ ...k, due: offset(-4) }, false, true).s, 'carry')
})

test('seed data contains overdue work so late tracking is visible', () => {
  const s = fresh()
  const late = allCards(s.cols).filter((k) => isLate(track(k, s.cols[DONE].cards.includes(k))))
  assert.equal(late.length, 3)
})

test('checklist progress overrides the manual percentage', () => {
  const k = locate(fresh().cols, 'c105')!.card
  assert.equal(progress(k), 50)
  assert.equal(progress({ ...k, subs: undefined }), k.pct)
})

test('grouping by category keeps every card exactly once', () => {
  const g = groupByTag(fresh().cols)
  assert.deepEqual(g.map((x) => x.title), ['Research', 'Design', 'Engineering', 'Quality', 'Content'])
  assert.equal(g.reduce((a, x) => a + x.cards.length, 0), 12)
})

test('retag, duplicate and update with a column change', () => {
  let s = reducer(fresh(), { type: 'retag', id: 'c100', tag: 'Design' })
  assert.equal(locate(s.cols, 'c100')?.card.tag, 'Design')
  s = reducer(s, { type: 'dup', id: 'c100' })
  assert.equal(allCards(s.cols).filter((k) => k.title.startsWith('Audit onboarding flow')).length, 2)
  s = reducer(s, { type: 'update', id: 'c101', patch: { title: 'Offline rules' }, colId: 'k4' })
  assert.equal(locate(s.cols, 'c101')?.ci, 3)
})

test('adding a member does not touch undo history', () => {
  const s = reducer(fresh(), { type: 'member', person: { id: 'p6', name: 'Zainab Raza', initials: 'ZR', role: 'Analyst' } })
  assert.equal(s.people.length, 6)
  assert.equal(s.past.length, 0)
})

test('archived sprints are deterministic, read-only data with some late work', () => {
  const sp = makeSprints()
  assert.deepEqual(Object.keys(sp).map(Number), [9, 10, 11, 12, 13])
  const st = sprintStats(sp[12].cols, true)
  assert.ok(st.tot >= 8 && st.done > 0 && st.hrs > 0)
  assert.equal(addDays(sp[13].start, 12), sp[13].end)
  assert.ok(CURRENT === 14)
})
