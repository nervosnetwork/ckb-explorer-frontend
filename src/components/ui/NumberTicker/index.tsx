import { useLayoutEffect, useRef } from 'react'
import classnames from 'classnames'
import { useMediaQuery } from '../../../hooks/browser'
import styles from './index.module.scss'

interface NumberTickerProps {
  value: number | null
  duration?: number
  className?: string
}

const formatter = new Intl.NumberFormat('en-US')

export function NumberTicker({ value, duration = 1000, className }: NumberTickerProps) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const counter = useRef<HTMLSpanElement>(null)
  const current = useRef(0)

  useLayoutEffect(() => {
    const el = counter.current
    const start = current.current
    if (!el || value == null || reducedMotion || duration <= 0 || start === value) {
      current.current = value ?? 0
      return
    }

    const startTime = performance.now()
    let frame: number
    const animate = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration))
      const next = Math.round(value + (start - value) * (1 - progress) ** 3)
      if (progress === 1 || next === value) {
        current.current = value
        el.textContent = ''
        return
      }
      if (next !== current.current) {
        el.textContent = formatter.format(next)
        current.current = next
      }
      frame = requestAnimationFrame(animate)
    }

    el.textContent = formatter.format(start)
    frame = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frame)
      el.textContent = ''
    }
  }, [value, duration, reducedMotion])

  return (
    <span className={classnames(styles.ticker, className)}>
      <span ref={counter} aria-hidden="true" />
      <span>{value == null ? '—' : formatter.format(value)}</span>
    </span>
  )
}
