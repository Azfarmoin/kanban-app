'use client'
import { useRef } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import type { Card, Group, Person } from '@/types'
import { DONE, progress } from '@/lib/board'
import { parse } from '@/lib/dates'
import { label, track } from '@/lib/track'
import type { Drag } from '@/hooks/useDrag'
import { Av, Ic, PATH } from './ui'

export type Ctx = {
  people: Person[]
  ro: boolean
  archived: boolean
  drag: Drag | null
  dragCard: Card | null
  statusOf: (id: string) => number
  tagText: (k: Card, si: number) => string
  hidden: (k: Card, si: number) => boolean
  open: (id: string) => void
  step: (id: string, d: number) => void
  remove: (id: string) => void
  down: (e: PointerEvent<HTMLElement>, id: string) => void
  moved: () => boolean
}

const PRIORITY = ['', 'low', 'medium', 'high']

export function CardView({ k, si, n, ctx, ghost }: { k: Card; si: number; n: number; ctx: Ctx; ghost?: boolean }) {
  const p = ctx.people.find((x) => x.id === k.assigneeId) ?? ctx.people[0]
  const av = (ctx.people.indexOf(p) % 5) + 1
  const done = si === DONE
  const T = track(k, done, ctx.archived)
  const pc = done ? 100 : progress(k)
  const dt = k.due ? parse(k.due) : null
  const subsDone = k.subs?.filter((s) => s.d).length ?? 0

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter') { e.preventDefault(); ctx.open(k.id) }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && !ctx.ro) { e.preventDefault(); ctx.remove(k.id) }
    else if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !ctx.ro) { e.preventDefault(); ctx.step(k.id, e.key === 'ArrowLeft' ? -1 : 1) }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const s = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling
      ;(s as HTMLElement | null)?.focus()
    }
  }

  return (
    <article
      className={`card${ghost ? ' ghost' : ''}${ctx.hidden(k, si) ? ' hide' : ''}`}
      tabIndex={ghost ? -1 : 0}
      data-id={k.id}
      data-who={k.assigneeId}
      data-p={k.priority}
      data-t={T.s}
      data-done={done ? '' : undefined}
      style={{ '--i': n, '--pct': `${pc}%` } as CSSProperties}
      onPointerDown={(e) => ctx.down(e, k.id)}
      onClick={(e) => { if (!ctx.moved() && !(e.target as HTMLElement).closest('button')) ctx.open(k.id) }}
      onKeyDown={onKey}
    >
      <div className="meta">
        <span className="ref">FW-{k.id.slice(1)}</span>
        <span className="tag">{ctx.tagText(k, si)}</span>
        {k.est > 0 && <span className="est"><Ic d={PATH.clock} />{k.est}h</span>}
        {!!k.subs?.length && <span className="est"><Ic d={PATH.check} />{subsDone}/{k.subs.length}</span>}
        {!!k.cm?.length && <span className="est"><Ic d={PATH.chat} />{k.cm.length}</span>}
        <span className="lvl" title={`Priority ${PRIORITY[k.priority]}`}>
          <span className="pl">High</span>
          <span className="bars"><i /><i /><i /></span>
        </span>
        <span className="tools">
          <button className="ic" aria-label="Move to previous column" disabled={si === 0} onClick={() => ctx.step(k.id, -1)}><Ic d={PATH.prev} /></button>
          <button className="ic" aria-label="Move to next column" disabled={si === DONE} onClick={() => ctx.step(k.id, 1)}><Ic d={PATH.next} /></button>
          <button className="ic del" aria-label="Delete card" onClick={() => ctx.remove(k.id)}><Ic d={PATH.trash} /></button>
        </span>
      </div>
      <h3>{k.title}</h3>
      <p>{k.details}</p>
      <div className="foot">
        <Av i={p.initials} n={av} />
        <span className="who"><b>{p.name}</b><small>{p.role}</small></span>
        {done ? (
          <span className={`done${T.s === 'late' ? ' late' : ''}`} title={label(T)}>
            <Ic d={PATH.check} />{T.s === 'late' ? label(T) : 'Shipped'}
          </span>
        ) : (
          dt && (
            <>
              {(T.s === 'overdue' || T.s === 'today' || T.s === 'carry') && <span className={`lt${T.s === 'carry' ? ' carry' : ''}`}>{label(T)}</span>}
              <span className={`due${T.s === 'overdue' ? ' late' : T.s === 'today' || T.s === 'soon' ? ' soon' : ''}`} title={label(T) || 'On track'}>
                <b>{dt.getDate()}</b><small>{dt.toLocaleDateString('en', { month: 'short' })}</small>
              </span>
            </>
          )
        )}
      </div>
    </article>
  )
}

function ColTitle({ g, canRename, editing, onEdit, onRename, lateN }: {
  g: Group; canRename: boolean; editing: boolean; lateN: number
  onEdit: (id: string | null) => void; onRename: (id: string, title: string) => void
}) {
  const cancelled = useRef(false)
  const commit = (v: string) => {
    if (!cancelled.current && v.trim()) onRename(g.id, v.trim())
    onEdit(null)
  }
  if (!editing)
    return (
      <button className="ct" data-late={lateN} disabled={!canRename} title={canRename ? 'Rename column' : undefined} onClick={() => { cancelled.current = false; onEdit(g.id) }}>
        {g.title}
      </button>
    )
  return (
    <input
      className="ce" defaultValue={g.title} maxLength={22} aria-label="Column name" autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit(e.currentTarget.value)
        if (e.key === 'Escape') { cancelled.current = true; onEdit(null) }
      }}
      onBlur={(e) => commit(e.currentTarget.value)}
    />
  )
}

function Composer({ people, who, onAdd, onClose }: {
  people: Person[]; who: string; onAdd: (title: string, who: string) => void; onClose: () => void
}) {
  return (
    <form
      className="comp"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const t = String(f.get('t')).trim()
        if (!t) return
        onAdd(t, String(f.get('w')))
        e.currentTarget.reset()
      }}
      onBlur={(e) => {
        const ta = e.currentTarget.elements.namedItem('t') as HTMLTextAreaElement
        if (!e.currentTarget.contains(e.relatedTarget as Node) && !ta.value.trim()) onClose()
      }}
    >
      <textarea
        className="ci" name="t" rows={2} maxLength={80} placeholder="What needs doing?" aria-label="Task title" autoFocus
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form!.requestSubmit() }
          if (e.key === 'Escape') onClose()
        }}
      />
      <div className="cr">
        <select className="cp" name="w" defaultValue={who} aria-label="Responsible">
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" type="submit">Add</button>
      </div>
    </form>
  )
}

export type ColumnProps = {
  g: Group; i: number; statusView: boolean; ctx: Ctx
  editing: boolean; composing: boolean; who: string; lateN: number
  onEdit: (id: string | null) => void; onRename: (id: string, title: string) => void
  onCompose: (id: string | null) => void; onQuickAdd: (id: string, title: string, who: string) => void
}

export function Column({ g, i, statusView, ctx, editing, composing, who, lateN, onEdit, onRename, onCompose, onQuickAdd }: ColumnProps) {
  const base = g.cards.filter((k) => k.id !== ctx.drag?.id)
  const here = ctx.drag?.list === g.id && ctx.dragCard
  const items: { k: Card; ghost: boolean }[] = base.map((k) => ({ k, ghost: false }))
  if (here) items.splice(Math.min(ctx.drag!.index, items.length), 0, { k: ctx.dragCard!, ghost: true })
  const empty = g.cards.length === 0
  const over = statusView && i === 2 && g.cards.length > 3

  return (
    <section className={`col${empty ? ' is-empty' : ''}${over ? ' over' : ''}`} data-col={g.id} aria-label={g.title}>
      <div className="col-head">
        <span className="num">0{i + 1}</span>
        <ColTitle g={g} canRename={statusView && !ctx.ro} editing={editing} lateN={lateN} onEdit={onEdit} onRename={onRename} />
        <span />
        <span className="count">{g.cards.length}</span>
      </div>
      <div className="listwrap">
        <div className="list" data-list={g.id}>
          {items.map(({ k, ghost }, j) => {
            const si = ctx.statusOf(k.id)
            return <CardView key={k.id + (ghost ? ':g' : '')} k={k} si={si} n={i * 3 + j} ctx={ctx} ghost={ghost} />
          })}
          {composing && <Composer people={ctx.people} who={who} onAdd={(t, w) => onQuickAdd(g.id, t, w)} onClose={() => onCompose(null)} />}
        </div>
        <div className="empty"><b>No tasks here</b>Drag a card in, or add one.</div>
      </div>
      {!composing && !ctx.ro && (
        <button className="addrow" onClick={() => onCompose(g.id)}><Ic d={PATH.plus} />Add a card</button>
      )}
    </section>
  )
}
