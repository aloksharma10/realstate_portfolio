"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, m, useMotionValueEvent, useScroll } from "motion/react"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { EASE } from "@/lib/motion"

/**
 * Floating WhatsApp button that appears once the visitor scrolls past the first screen. Hidden on
 * property pages on mobile, where the sticky price/CTA bar already offers WhatsApp.
 * Rendered in the layout (outside any transformed wrapper) so `position: fixed` stays viewport-relative.
 */
export function WhatsAppFab({ href }: { href: string }) {
  const { scrollY } = useScroll()
  const [visible, setVisible] = useState(false)
  const pathname = usePathname()
  const onPropertyPage = pathname.startsWith("/properties/")

  useMotionValueEvent(scrollY, "change", (y) => setVisible(y > 520))

  return (
    <AnimatePresence>
      {visible ? (
        <m.a
          key="wa"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          initial={{ opacity: 0, scale: 0.6, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 12 }}
          transition={{ duration: 0.4, ease: EASE }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.96 }}
          className={
            "fixed right-5 bottom-5 z-30 grid size-14 place-items-center rounded-full bg-[#1f8f4e] text-white shadow-lift outline-none focus-visible:ring-4 focus-visible:ring-[#1f8f4e]/40 md:right-8 md:bottom-8" +
            (onPropertyPage ? " max-lg:hidden" : "")
          }
        >
          <span aria-hidden className="absolute inset-0 animate-ping-soft rounded-full bg-[#1f8f4e]/40 motion-reduce:hidden" />
          <WhatsAppIcon className="relative size-6" />
        </m.a>
      ) : null}
    </AnimatePresence>
  )
}
