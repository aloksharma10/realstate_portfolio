"use client"

import { m, useInView, type Variants } from "motion/react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { fadeUp, STAGGER, VIEWPORT } from "@/lib/motion"

const noSubscribe = () => () => {}

/**
 * Scroll reveal that never hides server-rendered HTML: if JavaScript is slow or fails, the page is still
 * fully visible. Once hydrated, only content that is still below the fold is hidden, so it can fade in on
 * scroll and nothing on screen blinks. Content first rendered on the client (client-side navigation, new
 * filter results) starts hidden and animates in as usual.
 */
function useReveal(immediate: boolean) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, VIEWPORT)
  // useSyncExternalStore reads the server snapshot (false) only while hydrating; keep the first answer.
  const hydrating = !useSyncExternalStore(noSubscribe, () => true, () => false)
  const [fromServer] = useState(hydrating)
  const [belowFold, setBelowFold] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!fromServer || immediate || !el) return
    // The observer's first report comes after styles and layout are applied, unlike a measurement taken
    // while hydrating. Content already on screen (or scrolled past) stays visible.
    const io = new IntersectionObserver(([entry]) => {
      io.disconnect()
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) setBelowFold(true)
    })
    io.observe(el)
    return () => io.disconnect()
  }, [fromServer, immediate])

  const hidden = !immediate && !inView && (fromServer ? belowFold : true)
  return {
    ref: ref as React.Ref<never>, // one ref for whichever element `as` picks
    initial: fromServer ? false : ("hidden" as const),
    animate: hidden ? ("hidden" as const) : ("show" as const),
  }
}

type RevealProps = {
  children: React.ReactNode
  className?: string
  variants?: Variants
  delay?: number
  as?: "div" | "section" | "li" | "article"
}

/** Fade-up as it scrolls into view (once). For below-the-fold content only — hero uses CSS. */
export function Reveal({ children, className, variants = fadeUp, delay = 0, as = "div" }: RevealProps) {
  const Comp = m[as]
  const reveal = useReveal(false)
  return (
    <Comp className={className} variants={variants} transition={delay ? { delay } : undefined} {...reveal}>
      {children}
    </Comp>
  )
}

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: STAGGER } },
}

/** Parent for a grid/list whose children (StaggerItem) enter one after another. */
export function Stagger({
  children,
  className,
  as = "div",
  immediate = false,
}: {
  children: React.ReactNode
  className?: string
  as?: "div" | "ul"
  /** Animate on mount instead of on scroll (e.g. results that replace each other on filter change). */
  immediate?: boolean
}) {
  const Comp = m[as]
  const reveal = useReveal(immediate)
  return (
    <Comp className={className} variants={container} {...reveal}>
      {children}
    </Comp>
  )
}

export function StaggerItem({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode
  className?: string
  as?: "div" | "li"
}) {
  const Comp = m[as]
  return (
    <Comp className={className} variants={fadeUp}>
      {children}
    </Comp>
  )
}
