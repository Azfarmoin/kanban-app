'use client'
import { useState } from 'react'
import type { Dispatch, FormEvent } from 'react'
import type { Card, Column, Person } from '@/types'
import { DONE, TAGS, progress } from '@/lib/board'
import { addDays, fmt, today } from '@/lib/dates'
import { label, track } from '@/lib/track'
import type { Action } from '@/lib/store'
import { Av, Ic, Modal, PATH } from './ui'

export type FormValues = {
  title: string; details: string; assigneeId: string; tag: string; priority: 1 | 2 | 3
  due: string; col: string; est: number; pct: number; doneOn: string
}

export function CardForm({ init, col, tag, cols, people, onSave, onClose }: {
  init?: Card; col: string; tag: string; cols: Column[]; people: Person[]
  onSave: (v: FormValues) => void; onClose: () => void
}) {
  const [status, setStatus] = useState(col)
  const [err, setErr] = useState(false)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const title = String(f.get('title')).trim()
    if (!title) return setErr(true)
    onSave({
      title, details: String(f.get('details')).trim() || 'No details yet.', assigneeId: String(f.get('who')), tag: String(f.get('tag')),
      priority: Number(f.get('priority')) as 1 | 2 | 3, due: String(f.get('due')), col: status,
      est: Number(f.get('est')) || 0, pct: Number(f.get('pct')) || 0, doneOn: String(f.get('doneOn') ?? ''),
    })
    onClose()
  }
  return (
    <Modal id="dlg" label={init ? 'Edit card' : 'New card'} onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{init ? 'Edit ' : 'New '}<b>card</b></h2>
        <label>Title<input name="title" defaultValue={init?.title} maxLength={80} autoComplete="off" autoFocus /></label>
        {err && <div className="err" role="alert">A title is required.</div>}
        <label>Details<textarea name="details" defaultValue={init?.details} maxLength={200} /></label>
        <div className="row">
          <label>Responsible<select name="who" defaultValue={init?.assigneeId ?? people[0].id}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Category<select name="tag" defaultValue={init?.tag ?? tag}>{TAGS.map((t) => <option key={t}>{t}</option>)}</select></label>
        </div>
        <div className="row">
          <label>Priority<select name="priority" defaultValue={init?.priority ?? 2}><option value={1}>Low</option><option value={2}>Medium</option><option value={3}>High</option></select></label>
          <label>Due<input type="date" name="due" defaultValue={init?.due} /></label>
        </div>
        <div className="row">
          <label>Status<select name="col" value={status} onChange={(e) => setStatus(e.target.value)}>{cols.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label>Estimate (hours)<input type="number" name="est" min={0} max={999} step={0.5} inputMode="decimal" defaultValue={init?.est || ''} /></label>
        </div>
        <label>Progress<input type="range" name="pct" min={0} max={100} step={5} defaultValue={init?.pct ?? 0} /></label>
        {status === cols[DONE].id && <label>Submitted on<input type="date" name="doneOn" defaultValue={init?.doneOn ?? ''} /></label>}
        <div className="end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" type="submit">{init ? 'Save changes' : 'Create card'}</button>
        </div>
      </form>
    </Modal>
  )
}

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 6e4)
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

export function Details({ k, si, colTitle, people, ro, archived, dispatch, onEdit, onClose, flash }: {
  k: Card; si: number; colTitle: string; people: Person[]; ro: boolean; archived: boolean
  dispatch: Dispatch<Action>; onEdit: () => void; onClose: () => void; flash: (m: string, undo?: boolean) => void
}) {
  const [by, setBy] = useState(people[0].id)
  const [text, setText] = useState('')
  const [sub, setSub] = useState('')
  const done = si === DONE
  const T = track(k, done, archived)
  const pc = done ? 100 : progress(k)
  const p = people.find((x) => x.id === k.assigneeId) ?? people[0]
  const idx = (x: Person) => (people.indexOf(x) % 5) + 1
  const patch = (x: Partial<Card>) => dispatch({ type: 'update', id: k.id, patch: x })
  const push = (n: number) => { const t = today(); patch({ due: addDays(k.due && k.due > t ? k.due : t, n) }) }
  const long = (d: string) => new Date(d + 'T00:00').toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <Modal id="det" label="Card details" onClose={onClose}>
      <div className="dv">
        <div className="dv-top"><span className="ref">FW-{k.id.slice(1)}</span><span className="tag">{k.tag}</span><span className="dv-col">{colTitle}</span></div>
        <h2>{k.title}</h2>
        <p className="dv-d">{k.details}</p>
        <dl className="dv-g">
          <div><dt>Responsible</dt><dd><Av i={p.initials} n={idx(p)} />{p.name}<small>{p.role}</small></dd></div>
          <div><dt>Priority</dt><dd>{['', 'Low', 'Medium', 'High'][k.priority]}</dd></div>
          <div><dt>Due</dt><dd>{k.due ? long(k.due) : 'Not set'}</dd></div>
          <div><dt>Estimate</dt><dd>{k.est ? `${k.est} hours` : 'Not set'}</dd></div>
          <div><dt>Timing</dt><dd className={T.s === 'overdue' || T.s === 'late' ? 'lt' : ''}>{label(T) || (k.due ? 'On track' : 'No due date')}{done && k.doneOn && <small>Submitted {fmt(k.doneOn)}</small>}</dd></div>
        </dl>
        <div className="dv-p"><span>Progress</span><b>{pc}%</b><i><u style={{ width: `${pc}%` }} /></i></div>

        <div className="subs">
          <div className="subs-h">Checklist{!!k.subs?.length && <b>{k.subs.filter((s) => s.d).length}/{k.subs.length}</b>}</div>
          {(k.subs ?? []).map((s, i) => (
            <label key={i} className="sub">
              <input type="checkbox" checked={s.d} disabled={ro} onChange={(e) => patch({ subs: k.subs!.map((x, j) => (j === i ? { ...x, d: e.target.checked } : x)) })} />
              <span>{s.t}</span>
            </label>
          ))}
          <div className="sub-add">
            <input placeholder="Add a checklist item" maxLength={80} autoComplete="off" value={sub} onChange={(e) => setSub(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && sub.trim()) { patch({ subs: [...(k.subs ?? []), { t: sub.trim(), d: false }] }); setSub('') } }} />
            <button className="btn" onClick={() => { if (sub.trim()) { patch({ subs: [...(k.subs ?? []), { t: sub.trim(), d: false }] }); setSub('') } }}>Add</button>
          </div>
        </div>

        <div className="cms">
          <div className="subs-h">Comments{!!k.cm?.length && <b>{k.cm.length}</b>}</div>
          {(k.cm ?? []).map((m) => {
            const a = people.find((x) => x.id === m.by) ?? people[0]
            return (
              <div className="cm" key={m.id}>
                <Av i={a.initials} n={idx(a)} />
                <div>
                  <div className="cm-h"><b>{a.name}</b><span>{ago(m.t)}</span>
                    <button className="ic" aria-label="Delete comment" onClick={() => patch({ cm: k.cm!.filter((x) => x.id !== m.id) })}><Ic d={PATH.close} /></button>
                  </div>
                  <p>{m.x}</p>
                </div>
              </div>
            )
          })}
          <div className="cm-new">
            <select aria-label="Comment as" value={by} onChange={(e) => setBy(e.target.value)}>{people.map((x) => <option key={x.id} value={x.id}>Comment as {x.name}</option>)}</select>
            <textarea rows={2} maxLength={400} placeholder="Write a note or comment" value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && text.trim()) { patch({ cm: [...(k.cm ?? []), { id: 'm' + Date.now(), by, t: Date.now(), x: text.trim() }] }); setText('') } }} />
            <button className="btn primary" onClick={() => { if (text.trim()) { patch({ cm: [...(k.cm ?? []), { id: 'm' + Date.now(), by, t: Date.now(), x: text.trim() }] }); setText('') } }}>Comment</button>
          </div>
        </div>

        <div className="dv-act">
          <button className="btn" onClick={() => { dispatch({ type: 'dup', id: k.id }); onClose(); flash('Card duplicated') }}>Duplicate</button>
          <button className="btn" onClick={() => push(1)}>Move due +1 day</button>
          <button className="btn" onClick={() => push(7)}>+1 week</button>
        </div>
        <div className="end">
          <button className="btn del" data-a="del" onClick={() => { dispatch({ type: 'delete', id: k.id }); onClose(); flash('Card deleted', true) }}>Delete</button>
          <button className="btn" data-a="x" onClick={onClose}>Close</button>
          <button className="btn primary" data-a="edit" onClick={onEdit}>Edit card</button>
        </div>
      </div>
    </Modal>
  )
}

export function MemberForm({ onSave, onClose }: { onSave: (p: Omit<Person, 'id'>) => void; onClose: () => void }) {
  const [err, setErr] = useState(false)
  return (
    <Modal id="mdlg" label="New member" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const name = String(f.get('name')).trim()
        if (!name) return setErr(true)
        const w = name.split(/\s+/)
        onSave({ name, initials: (w[0][0] + (w[1]?.[0] ?? '')).toUpperCase(), role: String(f.get('role')).trim() || 'Team member' })
        onClose()
      }}>
        <h2>New <b>member</b></h2>
        <label>Name<input name="name" maxLength={30} autoComplete="off" autoFocus /></label>
        <label>Role<input name="role" maxLength={30} autoComplete="off" placeholder="Product designer" /></label>
        {err && <div className="err" role="alert">A name is required.</div>}
        <div className="end">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" type="submit">Add member</button>
        </div>
      </form>
    </Modal>
  )
}

export type SprintRow = { n: number; start: string; end: string; tot: number; done: number; late: number; hrs: number }

export function History({ rows, onPick, onClose }: { rows: SprintRow[]; onPick: (n: number) => void; onClose: () => void }) {
  const mx = Math.max(1, ...rows.map((r) => r.hrs))
  return (
    <Modal id="det" label="Sprint history" onClose={onClose}>
      <div className="dv">
        <h2>Sprint <em>history</em></h2>
        <div className="subs-h">Hours shipped per sprint</div>
        <div className="vel">
          {[...rows].reverse().map((r) => (
            <div key={r.n} className={r.n === 14 ? 'cur' : ''} title={`${r.hrs} h`}>
              <b>{r.hrs}h</b><u style={{ height: Math.round((r.hrs / mx) * 52) + 4 }} />{r.n}
            </div>
          ))}
        </div>
        <div className="sph">
          {rows.map((r) => (
            <button key={r.n} className="sp-r" onClick={() => onPick(r.n)}>
              <div><b>Sprint {r.n}</b>{r.n === 14 && <em className="cur-t">Current</em>}<br /><small>{fmt(r.start)} – {fmt(r.end)}</small></div>
              <div className="sp-m">
                {r.done}/{r.tot} shipped · {r.hrs} h{r.late > 0 && <> · <em className="lt">{r.late} late</em></>}<br />
                {r.tot - r.done ? `${r.tot - r.done} ${r.n === 14 ? 'in progress' : 'carried over'}` : 'Everything shipped'}
              </div>
            </button>
          ))}
        </div>
        <div className="end"><button className="btn primary" onClick={onClose}>Close</button></div>
      </div>
    </Modal>
  )
}
