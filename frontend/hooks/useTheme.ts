'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'light' | 'dark'

/** Follows the system theme until the user picks one; switches with a circular reveal when supported. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>('light')
  const chosen = useRef(false)

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme:dark)')
    const apply = (t: Theme) => {
      document.documentElement.dataset.theme = t
      setTheme(t)
    }
    apply(mq.matches ? 'dark' : 'light')
    const onChange = (e: MediaQueryListEvent) => {
      if (!chosen.current) apply(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const set = useCallback((next: Theme, origin?: HTMLElement) => {
    chosen.current = true
    const apply = () => {
      document.documentElement.dataset.theme = next
      setTheme(next)
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return apply()
    const r = (origin ?? document.body).getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document
      .startViewTransition(() => flushSync(apply))
      .ready.then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' },
        ),
      )
  }, [])

  return { theme, set }
}
