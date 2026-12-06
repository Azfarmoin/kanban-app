'use client'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { Card, SyncState } from '@/types'
import { DONE, allCards, groupByTag, locate, stamp } from '@/lib/board'
import { isLate, track } from '@/lib/track'
import { PEOPLE, seedColumns } from '@/lib/seed'
import { reducer, type State } from '@/lib/store'
import { CURRENT, currentRange, makeSprints, sprintStats } from '@/lib/sprints'
import { loadBoard, readCachedBoard, saveBoard, writeCachedBoard } from '@/lib/supabase/persistence'
import { useDrag, type Drag } from '@/hooks/useDrag'
import { useFlip } from '@/hooks/useFlip'
import { useTheme } from '@/hooks/useTheme'
import { Column, type Ctx } from './Board'
import { Header } from './Header'
import { CardForm, Details, History, MemberForm, type FormValues, type SprintRow } from './Dialogs'

type Form = { id?: string; col?: string; tag?: string }

// Direct link to this project's SQL editor, derived from the public Supabase URL.
const SQL_EDITOR_URL = (() => {
  const ref = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/^https?:\/\//, '').split('.')[0]
  return ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : 'https://supabase.com/dashboard'
})()

export default function App({ userId, email, onSignOut }: { userId: string; email: string; onSignOut: () => void }) {
  const [st, dispatch] = useReducer(reducer, undefined, (): State => ({ cols: stamp(seedColumns()), people: PEOPLE, past: [] }))
  const sprints = useMemo(() => makeSprints(), [])
  const [sprint, setSprint] = useState(CURRENT)
  const ro = sprint !== CURRENT
  const cols = ro ? sprints[sprint].cols : st.cols
  const range = ro ? sprints[sprint] : currentRange()
  const { people } = st

  const [view, setView] = useState<'status' | 'cat'>('status')
  const [filter, setFilter] = useState<string | null>(null)
  const [lateOnly, setLateOnly] = useState(false)
  const [editingCol, setEditingCol] = useState<string | null>(null)
  const [composing, setComposing] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [memberOpen, setMemberOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [cur, setCur] = useState(0)
  const [toast, setToast] = useState({ msg: '', on: false, undo: false, seq: 0 })
  const timer = useRef(0)
  const mainRef = useRef<HTMLElement>(null)
  const { theme, set: setTheme } = useTheme()
  useFlip()

  const [ready, setReady] = useState(false)
  const [sync, setSync] = useState<SyncState>('idle')
  const savedRef = useRef('')

  // Pull the signed-in user's board from Supabase once per session/user.
  useEffect(() => {
    let active = true
    setReady(false)
    setSync('idle')
    savedRef.current = ''

    ;(async () => {
      try {
        const board = await loadBoard(userId)
        if (!active) return
        if (board) {
          const people = board.people.length ? board.people : PEOPLE
          const hydrated = stamp(board.cols)
          dispatch({ type: 'hydrate', cols: board.cols, people })
          savedRef.current = JSON.stringify({ cols: hydrated, people })
          writeCachedBoard(userId, { cols: hydrated, people })
        } else {
          // First sign-in, or the migration has not run yet: reuse any local copy.
          const cached = readCachedBoard(userId)
          if (cached) dispatch({ type: 'hydrate', cols: cached.cols, people: cached.people.length ? cached.people : PEOPLE })
        }
      } catch (err) {
        if (!active) return
        console.error('Could not load the board from Supabase', err)
        const cached = readCachedBoard(userId)
        if (cached) dispatch({ type: 'hydrate', cols: cached.cols, people: cached.people.length ? cached.people : PEOPLE })
        setSync('error')
      } finally {
        if (active) setReady(true)
      }
    })()

    return () => { active = false }
  }, [userId])

  // Debounced write-through. The first save also creates the row for a new user.
  useEffect(() => {
    if (!ready) return
    const payload = { cols: st.cols, people: st.people }
    const serialized = JSON.stringify(payload)
    if (serialized === savedRef.current) return

    // Keep a local copy immediately, then push to Supabase shortly after.
    writeCachedBoard(userId, payload)
    setSync('saving')
    const t = window.setTimeout(async () => {
      try {
        await saveBoard(userId, payload)
        savedRef.current = serialized
        setSync('saved')
      } catch (err) {
        console.error('Could not save the board to Supabase', err)
        setSync('error')
      }
    }, 500)

    return () => clearTimeout(t)
  }, [ready, userId, st.cols, st.people])

  const groups = view === 'status' ? cols : groupByTag(cols)
  const statusOf = (id: string) => locate(cols, id)?.ci ?? 0
  const flash = (msg: string, undo = false) => {
    clearTimeout(timer.current)
    setToast((t) => ({ msg, on: true, undo, seq: t.seq + 1 }))
    timer.current = window.setTimeout(() => setToast((t) => ({ ...t, on: false })), undo ? 5000 : 2200)
  }
  const readOnly = () => (ro ? (flash('Past sprints are read only'), true) : false)
  const undo = () => {
    if (readOnly()) return
    if (!st.past.length) return flash('Nothing to undo')
    dispatch({ type: 'undo' })
    flash('Change undone')
  }

  const drag = useDrag(!ro, (d: Drag) => {
    if (view === 'status') {
      dispatch({ type: 'move', id: d.id, to: d.list, index: d.index })
      flash('Moved to ' + (cols.find((c) => c.id === d.list)?.title ?? ''))
    } else if (locate(cols, d.id)?.card.tag !== d.list.slice(4)) {
      dispatch({ type: 'retag', id: d.id, tag: d.list.slice(4) })
      flash('Moved to ' + d.list.slice(4))
    }
  })
  const dragCard = drag.drag ? locate(cols, drag.drag.id)?.card ?? null : null

  const goSprint = (n: number) => {
    if (n === sprint || n > CURRENT || (n !== CURRENT && !sprints[n])) return
    setDetailId(null); setForm(null); setComposing(null); setEditingCol(null); setHistoryOpen(false)
    setSprint(n)
  }

  const lateCount = (cards: Card[]) => cards.filter((k) => isLate(track(k, cols[DONE].cards.includes(k), ro))).length
  const ctx: Ctx = {
    people, ro, archived: ro, drag: drag.drag, dragCard, statusOf,
    tagText: (k, si) => (view === 'cat' ? cols[si].title : k.tag),
    hidden: (k, si) => (!!filter && k.assigneeId !== filter) || (lateOnly && !isLate(track(k, si === DONE, ro))),
    open: setDetailId,
    step: (id, d) => {
      if (readOnly()) return
      const to = cols[statusOf(id) + d]
      if (to) dispatch({ type: 'move', id, to: to.id, index: Infinity })
    },
    remove: (id) => { if (readOnly()) return; dispatch({ type: 'delete', id }); flash('Card deleted', true) },
    down: drag.onPointerDown,
    moved: drag.justDragged,
  }

  const openForm = (f: Form) => { if (!readOnly()) setForm(f) }
  const save = (v: FormValues, id?: string) => {
    const { col, doneOn, ...rest } = v
    if (id) dispatch({ type: 'update', id, patch: { ...rest, doneOn: doneOn || null }, colId: col })
    else dispatch({ type: 'add', colId: col, card: rest })
  }
  const quickAdd = (gid: string, title: string, who: string) => {
    const status = view === 'status'
    dispatch({ type: 'add', colId: status ? gid : cols[0].id, card: { title, details: 'No details yet.', assigneeId: who, priority: 2, due: '', tag: status ? 'General' : gid.slice(4), pct: 0, est: 0 } })
  }

  const all = allCards(cols)
  const late = lateCount(all)
  const rows: SprintRow[] = [CURRENT, ...Object.keys(sprints).map(Number).sort((a, b) => b - a)].map((n) => {
    const s = n === CURRENT ? { start: currentRange().start, end: currentRange().end } : sprints[n]
    return { n, start: s.start, end: s.end, ...sprintStats(n === CURRENT ? st.cols : sprints[n].cols, n !== CURRENT) }
  })

  useEffect(() => {
    document.body.classList.add('boot')
    const t = setTimeout(() => document.body.classList.remove('boot'), 1800)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => { document.body.classList.toggle('ro', ro) }, [ro])
  useEffect(() => { document.title = `Fieldwork - Sprint ${sprint}` }, [sprint])

  const first = useRef(true)
  const dir = useRef(1)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    document.querySelectorAll<HTMLElement>('main > .col').forEach((c, i) =>
      c.animate([{ opacity: 0, transform: `translateX(${-dir.current * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
    mainRef.current?.scrollTo({ left: 0 })
  }, [sprint, view])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const field = /INPUT|TEXTAREA|SELECT/.test(el.tagName)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !field) { e.preventDefault(); undo(); return }
      if (field || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (e.key === 'n') { e.preventDefault(); openForm({}) }
      else if (e.key === 't') setTheme(theme === 'dark' ? 'light' : 'dark')
      else if (e.key === 'v') setView((v) => (v === 'status' ? 'cat' : 'status'))
      else if (e.key === 'l') setLateOnly((x) => !x)
      else if (e.key === '[') { dir.current = -1; goSprint(sprint - 1) }
      else if (e.key === ']') { dir.current = 1; goSprint(sprint + 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // handlers read the latest render's values, so re-bind when they change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprint, ro, theme, st.past.length])

  const detail = detailId ? locate(cols, detailId) : null
  const formCard = form?.id ? locate(cols, form.id) : null

  if (!ready) {
    return (
      <div className="auth-splash" aria-busy="true" aria-live="polite">
        <span className="auth-spin" aria-hidden="true" />
        <span>Loading your board…</span>
      </div>
    )
  }

  return (
    <>
      {sync === 'error' && (
        <div className="sync-banner" role="alert">
          <span>Your board is saved on this device only. Apply the Supabase migration to sync it across devices.</span>
          <a className="btn" href={SQL_EDITOR_URL} target="_blank" rel="noreferrer">Open SQL editor</a>
          <button className="btn" onClick={() => window.location.reload()}>Retry</button>
        </div>
      )}
      <Header
        sprint={sprint} hasPrev={!!sprints[sprint - 1]} hasNext={sprint < CURRENT} ro={ro} range={range}
        theme={theme} onTheme={setTheme} view={view} onView={setView}
        people={people} filter={filter} onFilter={setFilter} onAddMember={() => setMemberOpen(true)}
        tasks={all.length} inFlight={cols[2].cards.length} shippedPct={all.length ? Math.round((cols[DONE].cards.length / all.length) * 100) : 0}
        late={late} lateOnly={lateOnly} onLate={() => setLateOnly((x) => !x)}
        counts={cols.map((c) => c.cards.length)} onAdd={() => openForm({})}
        onSprint={(n) => { dir.current = n < sprint ? -1 : 1; goSprint(n) }} onHistory={() => setHistoryOpen(true)}
        email={email} onSignOut={onSignOut} sync={sync}
      />
      <nav className="pager" aria-label="Columns">
        {groups.map((g, i) => (
          <button key={g.id} aria-current={i === cur} onClick={() => mainRef.current?.children[i].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })}>
            0{i + 1}<b>{g.cards.length}</b>
          </button>
        ))}
      </nav>
      <main id="board" ref={mainRef} aria-label="Kanban board"
        onScroll={(e) => { const m = e.currentTarget; setCur(Math.min(groups.length - 1, Math.round(m.scrollLeft / (m.scrollWidth / groups.length)))) }}>
        {groups.map((g, i) => (
          <Column
            key={g.id} g={g} i={i} statusView={view === 'status'} ctx={ctx}
            editing={editingCol === g.id} composing={composing === g.id} who={filter ?? people[0].id} lateN={lateCount(g.cards)}
            onEdit={setEditingCol} onRename={(id, title) => dispatch({ type: 'rename', colId: id, title })}
            onCompose={setComposing} onQuickAdd={quickAdd}
          />
        ))}
      </main>

      <div key={toast.seq} className={`toast${toast.on ? ' on' : ''}${toast.undo ? '' : ' plain'}`} role="status">
        <span>{toast.msg}</span>
        {toast.undo && <button onClick={undo}>Undo</button>}
      </div>

      {form && (
        <CardForm key={form.id ?? 'new'} init={formCard?.card} col={formCard ? cols[formCard.ci].id : form.col ?? cols[0].id} tag={form.tag ?? 'General'}
          cols={cols} people={people} onSave={(v) => save(v, form.id)} onClose={() => setForm(null)} />
      )}
      {detail && (
        <Details key={detail.card.id} k={detail.card} si={detail.ci} colTitle={cols[detail.ci].title} people={people} ro={ro} archived={ro}
          dispatch={(a) => { if (!readOnly()) dispatch(a) }} flash={flash}
          onEdit={() => { setForm({ id: detail.card.id }); setDetailId(null) }} onClose={() => setDetailId(null)} />
      )}
      {memberOpen && (
        <MemberForm onClose={() => setMemberOpen(false)}
          onSave={(p) => { dispatch({ type: 'member', person: { ...p, id: 'p' + (people.length + 1) } }); flash(p.name + ' added to the team') }} />
      )}
      {historyOpen && <History rows={rows} onClose={() => setHistoryOpen(false)} onPick={(n) => { dir.current = n < sprint ? -1 : 1; goSprint(n) }} />}
    </>
  )
}
