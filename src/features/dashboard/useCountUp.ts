'use client'
import { useEffect, useRef, useState } from 'react'

/** Counts a number up from where it was to its new value. Off for reduced motion. */
export function useCountUp(target: number, ms = 1000) {
  const [value, setValue] = useState(target)
  const from = useRef(0)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      from.current = target
      return
    }
    const start = performance.now()
    const begin = from.current
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms)
      const v = begin + (target - begin) * (1 - Math.pow(1 - k, 3))
      setValue(v)
      if (k < 1) raf = requestAnimationFrame(step)
      else from.current = target
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}
