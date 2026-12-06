import type { Column, Sprint } from '../types/index.ts'
import { addDays, offset } from './dates.ts'
import { DONE, allCards } from './board.ts'
import { isLate, track } from './track.ts'

export const CURRENT = 14
export const WORDS: Record<number, string> = { 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen' }
export const currentRange = () => ({ start: offset(-4), end: offset(8) })

const POOL: [string, string, string, number][] = [
  ['Audit onboarding flow', 'Review the first-session experience and identify friction.', 'Research', 6],
  ['Define offline sync rules', 'Decide which records stay editable offline.', 'Engineering', 8],
  ['Plan accessibility review', 'Schedule screen reader testing for core flows.', 'Quality', 4],
  ['Redesign empty states', 'Replace placeholder screens with clear next actions.', 'Design', 5],
  ['Migrate push provider', 'Move notification delivery to the new vendor SDK.', 'Engineering', 12],
  ['Build payment sheet', 'Card entry with inline validation and clear errors.', 'Engineering', 16],
  ['Write release notes', 'Draft the weekly store release notes.', 'Content', 2],
  ['Typography pass', 'Apply the type scale across the core screens.', 'Design', 6],
  ['Crash reporting setup', 'Connect the release health dashboard.', 'Engineering', 5],
  ['Interview five new users', 'Run short sessions on the signup flow.', 'Research', 8],
  ['Rewrite profile API', 'Reduce payload size and add caching.', 'Engineering', 10],
  ['Icon set cleanup', 'Unify stroke weight and sizes across icons.', 'Design', 4],
  ['Help center articles', 'Publish guides for the top ten questions.', 'Content', 6],
  ['Regression test suite', 'Automate the checkout regression checks.', 'Quality', 9],
  ['Analytics event audit', 'Verify naming and coverage of tracked events.', 'Research', 5],
  ['Onboarding copy refresh', 'Rewrite welcome screens in plain language.', 'Content', 3],
  ['Search latency fixes', 'Index tuning for the main query path.', 'Engineering', 4],
  ['Dark mode tokens', 'Publish colour tokens for both themes.', 'Design', 8],
]
const LATE_OFFSETS = [0, 0, -1, 1, 0, 2, -1, 0, 3, 0]

/** Five archived sprints (9 to 13) with realistic, deterministic content. */
export function makeSprints(): Record<number, Sprint> {
  const out: Record<number, Sprint> = {}
  for (let i = 0; i < 5; i++) {
    const n = 9 + i
    const start = offset(-4 - 14 * (CURRENT - n))
    const cols: Column[] = ['Backlog', 'Ready', 'In progress', 'In review', 'Shipped'].map((title, x) => ({ id: 'k' + (x + 1), title, cards: [] }))
    const m = 8 + (i % 3)
    for (let j = 0; j < m; j++) {
      const q = POOL[(i * 5 + j * 3) % POOL.length]
      const st = j < m - 2 ? DONE : j === m - 2 ? 3 : i % 2 ? 2 : DONE
      const due = addDays(start, 3 + ((j * 3) % 10))
      cols[st].cards.push({
        id: 'c' + (40 + i * 10 + j), title: q[0], details: q[1], tag: q[2], est: q[3],
        assigneeId: 'p' + (((i + j) % 5) + 1),
        priority: ([1, 2, 3, 2, 1, 3] as const)[(i + j) % 6],
        due, doneOn: st === DONE ? addDays(due, LATE_OFFSETS[(i + j) % 10]) : null,
        pct: st === DONE ? 100 : st === 3 ? 85 : 60,
      })
    }
    out[n] = { n, start, end: addDays(start, 12), cols }
  }
  return out
}

export function sprintStats(cols: Column[], archived: boolean) {
  const all = allCards(cols)
  const done = cols[DONE].cards
  return {
    tot: all.length,
    done: done.length,
    late: all.filter((k) => isLate(track(k, done.includes(k), archived))).length,
    hrs: done.reduce((a, k) => a + k.est, 0),
  }
}
