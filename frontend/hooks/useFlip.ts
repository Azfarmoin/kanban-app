'use client'
import { useLayoutEffect, useRef } from 'react'

type Pos = { x: number; y: number }
const EASE = 'cubic-bezier(.2,.8,.2,1)'

const pos = (el: HTMLElement): Pos => {
  const r = el.getBoundingClientRect()
  const main = document.querySelector('main')
  const list = el.closest<HTMLElement>('[data-list]')
  return { x: r.left + (main?.scrollLeft ?? 0), y: r.top + (list?.scrollTop ?? 0) }
}

/** After every render, glides cards from their previous position to the new one and eases new cards in. */
export function useFlip() {
  const prev = useRef(new Map<string, Pos>())
  useLayoutEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
    const next = new Map<string, Pos>()
    document.querySelectorAll<HTMLElement>('[data-id]').forEach((el) => {
      if (el.classList.contains('lifted')) return
      const id = el.dataset.id!
      const n = pos(el)
      next.set(id, n)
      const o = prev.current.get(id)
      if (reduced) return
      if (o && (o.x !== n.x || o.y !== n.y)) {
        el.animate([{ transform: `translate(${o.x - n.x}px,${o.y - n.y}px)` }, { transform: 'none' }], { duration: 240, easing: EASE })
      } else if (!o && prev.current.size) {
        el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE })
      }
    })
    prev.current = next
  })
}
