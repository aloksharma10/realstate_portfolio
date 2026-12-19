import type { Transition, Variants } from "motion/react"

/** Motion tokens — keep every animation on the site speaking the same language. */
export const EASE = [0.22, 1, 0.36, 1] as const // easeOutQuint-like: fast start, long soft landing
export const DURATION = { fast: 0.25, base: 0.6, slow: 0.9 } as const
export const STAGGER = 0.08

export const transition: Transition = { duration: DURATION.base, ease: EASE }

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition },
}

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition },
}

/** Reveal once, when the element is ~10% into the viewport. */
export const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" } as const
