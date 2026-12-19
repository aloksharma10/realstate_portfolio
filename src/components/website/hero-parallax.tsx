"use client"

import { useRef } from "react"
import { m, useScroll, useTransform } from "motion/react"

/** Moves the hero image up to 80px slower than the page as you scroll past it. */
export function HeroParallax({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], [0, 80])
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <m.div style={{ y }} className="absolute -inset-x-0 -top-0 -bottom-24">
        {children}
      </m.div>
    </div>
  )
}
