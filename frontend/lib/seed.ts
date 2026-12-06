import type { Card, Column, Person, Priority } from '../types/index.ts'
import { offset } from './dates.ts'

export const PEOPLE: Person[] = [
  { id: 'p1', name: 'Aisha Khan', initials: 'AK', role: 'Product designer' },
  { id: 'p2', name: 'Hamza Ali', initials: 'HA', role: 'Mobile engineer' },
  { id: 'p3', name: 'Sara Ahmed', initials: 'SA', role: 'QA lead' },
  { id: 'p4', name: 'Bilal Hussain', initials: 'BH', role: 'Backend engineer' },
  { id: 'p5', name: 'Omar Farooq', initials: 'OF', role: 'Platform engineer' },
]

/** Dates are relative to today so the demo always contains overdue, due-today and upcoming work. */
export function seedColumns(): Column[] {
  let n = 100
  const hoursAgo = (h: number) => Date.now() - h * 36e5
  const c = (
    title: string, details: string, assigneeId: string, priority: Priority,
    due: string, tag: string, pct: number, est: number, x: Partial<Card> = {},
  ): Card => ({ id: 'c' + n++, title, details, assigneeId, priority, due, tag, pct, est, doneOn: null, ...x })
  return [
    { id: 'k1', title: 'Backlog', cards: [
      c('Audit onboarding flow', 'Review the first-session experience and identify unnecessary friction.', 'p1', 2, offset(10), 'Research', 10, 6),
      c('Define offline sync rules', 'Decide which records stay editable without a connection.', 'p4', 1, offset(11), 'Engineering', 0, 8),
      c('Plan accessibility review', 'Schedule screen reader testing for checkout and settings.', 'p3', 1, offset(14), 'Quality', 0, 4),
    ] },
    { id: 'k2', title: 'Ready', cards: [
      c('Redesign empty states', 'Replace placeholder screens with clear next actions.', 'p3', 2, offset(4), 'Design', 0, 5),
      c('Migrate push provider', 'Move notification delivery to the new vendor SDK.', 'p2', 3, offset(-2), 'Engineering', 25, 12, {
        subs: [{ t: 'Choose vendor SDK', d: true }, { t: 'Migrate token registration', d: false }, { t: 'Test delivery on Android', d: false }],
        cm: [{ id: 'm3', by: 'p4', t: hoursAgo(50), x: 'The vendor SDK needs the new token format. I will share the migration notes.' }],
      }),
    ] },
    { id: 'k3', title: 'In progress', cards: [
      c('Build payment sheet', 'Implement card entry with inline validation and clear errors.', 'p2', 3, offset(2), 'Engineering', 70, 16, {
        subs: [{ t: 'Card form layout', d: true }, { t: 'Inline validation', d: true }, { t: 'Error states', d: false }, { t: 'QA pass', d: false }],
        cm: [
          { id: 'm1', by: 'p3', t: hoursAgo(26), x: 'Can we confirm the error copy with design before QA starts?' },
          { id: 'm2', by: 'p2', t: hoursAgo(5), x: 'Validation states are done. Error messages are waiting on final wording.' },
        ],
      }),
      c('Rewrite profile API', 'Reduce payload size and add field-level caching.', 'p5', 2, offset(-1), 'Engineering', 45, 10),
      c('Typography pass', 'Apply the new type scale across the five core screens.', 'p1', 1, offset(5), 'Design', 20, 6),
    ] },
    { id: 'k4', title: 'In review', cards: [
      c('Search latency fixes', 'Index tuning brought the median response under 120 ms.', 'p4', 2, offset(0), 'Engineering', 90, 4),
      c('Release notes template', 'Draft the format for weekly store release notes.', 'p3', 1, offset(1), 'Content', 85, 2),
    ] },
    { id: 'k5', title: 'Shipped', cards: [
      c('Dark mode tokens', 'Colour tokens published and adopted by every component.', 'p1', 2, offset(-4), 'Design', 100, 8, { doneOn: offset(-2) }),
      c('Crash reporting setup', 'Release health dashboard connected to production builds.', 'p5', 3, offset(-7), 'Engineering', 100, 5, { doneOn: offset(-8) }),
    ] },
  ]
}
