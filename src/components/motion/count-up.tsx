"use client"

import { useEffect, useRef } from "react"
import { animate, useInView, useReducedMotion } from "motion/react"
import { EASE } from "@/lib/motion"

/**
 * Counts up to a stat like "15+", "500", "1,200+" or "98%" when it scrolls into view. Non-numeric values
 * ("Since 1998") render as-is. The final text is server-rendered, so crawlers and no-JS visitors see it.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" })
  const reduce = useReducedMotion()
  const match = /^(\D*)([\d,]+(?:\.\d+)?)(.*)$/.exec(value)

  useEffect(() => {
    const el = ref.current
    if (!el || reduce || !match) return
    const [, prefix, digits, suffix] = match
    const target = Number(digits.replace(/,/g, ""))
    const decimals = digits.includes(".") ? digits.split(".")[1].length : 0
    const fmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })
    // Off-screen after hydration: park at zero so the count starts from 0 when it scrolls in.
    if (!inView) {
      el.textContent = `${prefix}${fmt.format(0)}${suffix}`
      return
    }
    const controls = animate(0, target, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = `${prefix}${fmt.format(v)}${suffix}`
      },
    })
    return () => controls.stop()
    // match is derived from value; depending on value avoids re-running on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, value])

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  )
}
