"use client"

import Link from "next/link"
import { useState } from "react"
import { m } from "motion/react"
import { cn } from "cn"
import { Menu, Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Logo } from "@/components/shared/logo"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { EASE, STAGGER } from "@/lib/motion"
import { NAV_LINKS, isActive } from "./nav-links"

type Props = {
  companyName: string
  logoPath: string | null
  whatsappHref: string | null
  phoneHref: string | null
  phoneLabel: string | null
  tone: "light" | "dark"
  pathname: string | null
}

export function MobileNav({ companyName, logoPath, whatsappHref, phoneHref, phoneLabel, tone, pathname }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("lg:hidden", tone === "light" && "text-white hover:bg-white/10 hover:text-white")}
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[86vw] max-w-sm flex-col gap-0 bg-background p-0">
        <div className="border-b px-6 py-5">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation and contact options</SheetDescription>
          <Logo name={companyName} logoPath={logoPath} />
        </div>
        <nav aria-label="Mobile" className="flex-1 px-6 py-8">
          <ul className="space-y-1">
            {NAV_LINKS.map((link, i) => {
              const active = isActive(pathname, link.href)
              return (
                <m.li
                  key={link.href}
                  initial={{ opacity: 0, x: 16 }}
                  animate={open ? { opacity: 1, x: 0 } : { opacity: 0, x: 16 }}
                  transition={{ duration: 0.45, ease: EASE, delay: open ? 0.1 + i * STAGGER : 0 }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between border-b border-border/60 py-4 font-display text-[1.75rem] leading-none transition-colors",
                      active ? "text-primary" : "text-foreground/70 hover:text-primary"
                    )}
                  >
                    {link.label}
                    {active ? <span aria-hidden className="hairline w-6" /> : null}
                  </Link>
                </m.li>
              )
            })}
          </ul>
        </nav>
        <div className="space-y-3 border-t bg-secondary/60 px-6 py-6">
          {whatsappHref ? (
            <Button asChild variant="whatsapp" size="lg" className="w-full">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-4" />
                Chat on WhatsApp
              </a>
            </Button>
          ) : null}
          {phoneHref ? (
            <Button asChild variant="outline" size="lg" className="w-full">
              <a href={phoneHref}>
                <Phone className="size-4" aria-hidden />
                {phoneLabel ?? "Call us"}
              </a>
            </Button>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
