"use client"

import { LazyMotion, MotionConfig, domAnimation } from "motion/react"

/**
 * LazyMotion + the `m` components keep motion's footprint small (~15 KB) by loading only the DOM
 * animation features. reducedMotion="user" disables transform/layout animation for visitors who
 * ask their OS for reduced motion — opacity fades still run, so nothing is ever left invisible.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
