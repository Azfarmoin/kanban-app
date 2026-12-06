'use client'
import type { Person, SyncState } from '@/types'
import { fmt } from '@/lib/dates'
import { WORDS } from '@/lib/sprints'
import type { Theme } from '@/hooks/useTheme'
import { Ic, Num, PATH } from './ui'

export type HeaderProps = {
  sprint: number; hasPrev: boolean; hasNext: boolean; ro: boolean; range: { start: string; end: string }
  theme: Theme; onTheme: (t: Theme, el: HTMLElement) => void
  view: 'status' | 'cat'; onView: (v: 'status' | 'cat') => void
  people: Person[]; filter: string | null; onFilter: (id: string | null) => void; onAddMember: () => void
  tasks: number; inFlight: number; shippedPct: number; late: number; lateOnly: boolean; onLate: () => void
  counts: number[]; onAdd: () => void; onSprint: (n: number) => void; onHistory: () => void
  email: string; onSignOut: () => void; sync: SyncState
}

const SYNC_TEXT: Record<SyncState, string> = {
  idle: '',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Sync failed',
}

export function Header(p: HeaderProps) {
  return (
    <header>
      <div className="top">
        <div className="eyebrow">
          <i /><em>Fieldwork</em><span>Mobile app relaunch</span>
          <span>{'  ·  '}{fmt(p.range.start)} – {fmt(p.range.end)}</span>
          {p.ro && <span className="rotag">Archived · read only</span>}
          {p.sync !== 'idle' && <span className={`synctag ${p.sync}`} title={p.sync === 'error' ? 'Changes are not being saved to Supabase.' : 'Board sync status'}>{SYNC_TEXT[p.sync]}</span>}
        </div>
        <div className="actions">
          <div className="sp" id="sp">
            <button aria-label="Previous sprint" disabled={!p.hasPrev} onClick={() => p.onSprint(p.sprint - 1)}><Ic d={PATH.prev} /></button>
            <button id="spall" aria-label="Sprint history" onClick={p.onHistory}>Sprint {p.sprint}</button>
            <button aria-label="Next sprint" disabled={!p.hasNext} onClick={() => p.onSprint(p.sprint + 1)}><Ic d={PATH.next} /></button>
          </div>
          {p.ro && <button className="btn" onClick={() => p.onSprint(14)}>Back to current sprint</button>}
          <div className="seg" id="view" data-v={p.view} role="radiogroup" aria-label="Group cards by" title="Group cards by (V)">
            <span className="seg-i" />
            <button role="radio" aria-checked={p.view === 'status'} onClick={() => p.onView('status')}>Status</button>
            <button role="radio" aria-checked={p.view === 'cat'} onClick={() => p.onView('cat')}>Category</button>
          </div>
          <div className="seg" id="theme" role="radiogroup" aria-label="Theme" title="Switch theme (T)">
            <span className="seg-i" />
            <button role="radio" aria-checked={p.theme === 'light'} onClick={(e) => p.onTheme('light', e.currentTarget)}>Day</button>
            <button role="radio" aria-checked={p.theme === 'dark'} onClick={(e) => p.onTheme('dark', e.currentTarget)}>Night</button>
          </div>
          <button className="btn primary" id="add" onClick={p.onAdd}><Ic d={PATH.plus} />Add card<kbd>N</kbd></button>
          <button className="btn acct" onClick={p.onSignOut} title={`Signed in as ${p.email}`} aria-label={`Signed in as ${p.email}. Sign out`}>
            Sign out
          </button>
        </div>
      </div>
      <div className="hero">
        <h1>Sprint <em>{WORDS[p.sprint]}</em></h1>
        <div className="stats">
          <div className="stat"><strong><Num v={p.tasks} /></strong><span>Tasks</span></div>
          <div className="stat"><strong><Num v={p.inFlight} /></strong><span>In flight</span></div>
          <div className="stat"><strong><span><Num v={p.shippedPct} /></span><sup>%</sup></strong><span>Shipped</span></div>
          <button className={`stat late${p.late > 0 ? ' risk' : ''}`} id="lateBtn" aria-pressed={p.lateOnly} title="Show only late tasks (L)" onClick={p.onLate}>
            <strong><Num v={p.late} /></strong><span>Late</span>
          </button>
        </div>
      </div>
      <div className="bar-row">
        <div className="bar" role="img" aria-label="Task distribution across columns">
          {p.counts.map((c, i) => <div key={i} style={{ flexGrow: c }} />)}
        </div>
        <div className="team">
          <span>Team</span>
          <div className="stack">
            {p.people.map((m, i) => (
              <button key={m.id} className={`av a${(i % 5) + 1}`} aria-pressed={p.filter === m.id} aria-label={`Filter by ${m.name}`} title={m.name}
                onClick={() => p.onFilter(p.filter === m.id ? null : m.id)}>{m.initials}</button>
            ))}
            <button className="av add" aria-label="Add team member" title="Add team member" onClick={p.onAddMember}>+</button>
          </div>
        </div>
      </div>
    </header>
  )
}
