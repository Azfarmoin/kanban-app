'use client'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export const PATH = {
  prev: 'M15 6l-6 6 6 6',
  next: 'M9 6l6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  check: 'M5 12l5 5 9-10',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  chat: 'M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.6A8 8 0 1 1 21 12z',
  close: 'M6 6l12 12M18 6L6 18',
}

export const Ic = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
)

export const Av = ({ i, n, className = '' }: { i: string; n: number; className?: string }) => (
  <span className={`av a${n} ${className}`} aria-hidden="true">{i}</span>
)

/** Native <dialog> opened modally on mount; closes on Escape or backdrop click. */
export function Modal({ id, label, onClose, children }: { id: string; label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog id={id} ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }}>
      {children}
    </dialog>
  )
}

/** Counts up to its value so header figures feel alive. */
export function Num({ v }: { v: number }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const a = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 500)
      setShown(Math.round(a + (v - a) * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = v
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [v])
  return <>{shown}</>
}
