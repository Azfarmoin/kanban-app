'use client'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as RPointerEvent } from 'react'

export type Drag = { id: string; list: string; index: number }
type Session = {
  el: HTMLElement; id: string; sx: number; sy: number; ox: number; oy: number
  on: boolean; touch: boolean; clone?: HTMLElement; timer?: number; raf?: number
  cur?: Drag; last?: { clientX: number; clientY: number }
}

/**
 * Pointer-based card dragging. A floating clone follows the pointer, the real card becomes a dashed
 * placeholder at the drop position (rendered by React from `drag`), and `onDrop` fires on release.
 * Mouse starts after 5px of movement; touch starts after a 200ms press so swiping still scrolls.
 */
export function useDrag(enabled: boolean, onDrop: (d: Drag) => void) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const s = useRef<Session | null>(null)
  const on = useRef(enabled)
  const cb = useRef(onDrop)
  const jd = useRef(0)
  on.current = enabled
  cb.current = onDrop

  function place(p: { clientX: number; clientY: number }) {
    const st = s.current!
    st.last = p
    st.clone!.style.translate = `${p.clientX - st.ox}px ${p.clientY - st.oy}px`
    const u = document.elementFromPoint(p.clientX, p.clientY) as HTMLElement | null
    const list = (u?.closest('[data-list]') ?? u?.closest('[data-col]')?.querySelector('[data-list]')) as HTMLElement | null
    if (!list) return
    const cards = [...list.querySelectorAll<HTMLElement>('[data-id]:not(.ghost)')]
    let index = cards.length
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect()
      if (p.clientY < r.top + r.height / 2) { index = i; break }
    }
    const next = { id: st.id, list: list.dataset.list!, index }
    if (!st.cur || st.cur.list !== next.list || st.cur.index !== next.index) { st.cur = next; setDrag(next) }
  }

  function loop() {
    const st = s.current
    if (!st || !st.on) return
    const p = st.last
    if (p) {
      const m = document.querySelector('main')
      if (m) {
        const b = m.getBoundingClientRect()
        if (p.clientX < b.left + 56) m.scrollLeft -= 14
        else if (p.clientX > b.right - 56) m.scrollLeft += 14
      }
      const l = (document.elementFromPoint(p.clientX, p.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-list]')
      if (l) {
        const r = l.getBoundingClientRect()
        if (p.clientY < r.top + 48) l.scrollTop -= 10
        else if (p.clientY > r.bottom - 48) l.scrollTop += 10
      }
      place(p)
    }
    st.raf = requestAnimationFrame(loop)
  }

  function start() {
    const st = s.current!
    const r = st.el.getBoundingClientRect()
    st.on = true
    st.ox = st.sx - r.left
    st.oy = st.sy - r.top
    const clone = st.el.cloneNode(true) as HTMLElement
    clone.classList.add('lifted')
    clone.removeAttribute('tabindex')
    Object.assign(clone.style, {
      position: 'fixed', left: '0', top: '0', margin: '0', width: r.width + 'px', height: r.height + 'px',
      pointerEvents: 'none', zIndex: '999', transition: 'none', translate: `${r.left}px ${r.top}px`,
    })
    document.body.appendChild(clone)
    st.clone = clone
    const list = st.el.closest<HTMLElement>('[data-list]')!
    st.cur = { id: st.id, list: list.dataset.list!, index: [...list.querySelectorAll('[data-id]')].indexOf(st.el) }
    setDrag(st.cur)
    document.body.classList.add('dragging')
    navigator.vibrate?.(10)
    st.raf = requestAnimationFrame(loop)
  }

  function end() {
    const st = s.current
    if (!st) return
    window.clearTimeout(st.timer)
    s.current = null
    if (!st.on) return
    cancelAnimationFrame(st.raf!)
    jd.current = Date.now()
    document.body.classList.remove('dragging')
    const clone = st.clone!
    const finish = () => { clone.remove(); cb.current(st.cur!); setDrag(null) }
    const ghost = document.querySelector<HTMLElement>('.card.ghost')
    if (!ghost || matchMedia('(prefers-reduced-motion:reduce)').matches) return finish()
    const r = ghost.getBoundingClientRect()
    clone.animate(
      [{ translate: clone.style.translate, scale: '1.03', rotate: '1.2deg' }, { translate: `${r.left}px ${r.top}px`, scale: '1', rotate: '0deg' }],
      { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
    ).onfinish = finish
  }

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const st = s.current
      if (!st) return
      if (!st.on) {
        const d = Math.hypot(e.clientX - st.sx, e.clientY - st.sy)
        if (st.touch) { if (d > 8) { clearTimeout(st.timer); s.current = null } return }
        if (d < 5) return
        start()
      }
      place(e)
    }
    const block = (e: TouchEvent) => { if (s.current?.on) e.preventDefault() }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    window.addEventListener('touchmove', block, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('touchmove', block)
    }
    // handlers only touch refs and a stable state setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onPointerDown = (e: RPointerEvent<HTMLElement>, id: string) => {
    if (!on.current || (e.pointerType === 'mouse' && e.button !== 0) || (e.target as HTMLElement).closest('button')) return
    const st: Session = { el: e.currentTarget, id, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, on: false, touch: e.pointerType !== 'mouse' }
    s.current = st
    if (st.touch) st.timer = window.setTimeout(() => { if (s.current === st && !st.on) start() }, 200)
  }

  return { drag, onPointerDown, justDragged: () => Date.now() - jd.current < 300 }
}
