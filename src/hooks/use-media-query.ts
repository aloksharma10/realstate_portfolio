"use client"

import { useSyncExternalStore } from "react"

/**
 * True when the CSS media query matches. useSyncExternalStore (not useState+useEffect) so there is no
 * extra render and no hydration flash; the server snapshot is `false` (mobile-last default).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** Matches lorrigo-v2's breakpoint for switching Dialog → bottom drawer. */
export const useIsMobile = () => useMediaQuery("(max-width: 639px)")
