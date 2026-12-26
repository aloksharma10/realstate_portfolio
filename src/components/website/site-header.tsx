"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { m, useMotionValueEvent, useScroll } from "motion/react"
import { cn } from "cn"
import { Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Logo } from "@/components/shared/logo"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { MobileNav } from "./mobile-nav"
import { NAV_LINKS, isActive } from "./nav-links"
import { EASE } from "@/lib/motion"
import type { LogoLook } from "@/lib/look"

/** Routes that open on a dark section (home hero, navy page header): the header starts transparent there. */
const DARK_TOP = new Set(["/", "/properties", "/about", "/contact"])

type Props = {
  companyName: string
  logoPath: string | null
  logoLook?: LogoLook
  whatsappHref: string | null
  phoneHref: string | null
  phoneLabel: string | null
}

/**
 * Transparent over a dark opening section (DARK_TOP), solid with blur once scrolled; hides while scrolling down and
 * returns on scroll up. The transform is on the header itself, never on a page wrapper, so fixed
 * elements elsewhere (WhatsApp button, mobile CTA bar) keep the viewport as their containing block.
 */
export function SiteHeader(props: Props) {
  return <SiteHeaderView {...props} pathname={usePathname()} />
}

/**
 * The header without the pathname hook. The layout uses it with `pathname={null}` as the Suspense
 * fallback, so routes with dynamic params (/properties/[slug]) still prerender a header in their shell.
 */
export function SiteHeaderView({
  companyName,
  logoPath,
  logoLook,
  whatsappHref,
  phoneHref,
  phoneLabel,
  pathname,
}: Props & { pathname: string | null }) {
  const overHero = pathname !== null && DARK_TOP.has(pathname)
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 80)
    setHidden(y > 400 && y > prev + 4)
    if (y < prev - 4) setHidden(false)
  })

  const transparent = overHero && !scrolled
  const tone = transparent ? "light" : "dark"

  return (
    <m.header
      initial={false}
      animate={{ y: hidden ? "-100%" : "0%" }}
      transition={{ duration: 0.35, ease: EASE }}
      className={cn(
        "fixed inset-x-0 top-0 z-40 h-(--header-height) transition-[background-color,border-color,box-shadow] duration-500",
        transparent
          ? "border-b border-transparent bg-gradient-to-b from-navy-deep/50 to-transparent"
          : "border-b border-border/70 bg-background/85 shadow-soft backdrop-blur-md supports-[backdrop-filter]:bg-background/75"
      )}
    >
      <div className="container-page flex h-full items-center justify-between gap-6">
        <Link href="/" aria-label={`${companyName} — home`} className="shrink-0 rounded-sm">
          <Logo name={companyName} logoPath={logoPath} tone={tone} look={logoLook} />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-9">
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link.href)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative py-2 text-[0.8rem] font-medium tracking-[0.14em] uppercase transition-colors",
                      transparent ? "text-white/85 hover:text-white" : "text-foreground/75 hover:text-primary",
                      active && (transparent ? "text-white" : "text-primary")
                    )}
                  >
                    {link.label}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-500 ease-out",
                        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {phoneHref && phoneLabel ? (
            <a
              href={phoneHref}
              className={cn(
                "hidden items-center gap-2 px-2 text-sm font-medium xl:flex",
                transparent ? "text-white/90 hover:text-white" : "text-primary"
              )}
            >
              <Phone className="size-4" aria-hidden />
              {phoneLabel}
            </a>
          ) : null}
          {whatsappHref ? (
            <Button asChild variant="gold" size="sm" className="hidden h-9 px-4 sm:inline-flex">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-4" />
                WhatsApp
              </a>
            </Button>
          ) : null}
          <MobileNav
            logo={<Logo name={companyName} logoPath={logoPath} look={logoLook} />}
            whatsappHref={whatsappHref}
            phoneHref={phoneHref}
            phoneLabel={phoneLabel}
            tone={tone}
            pathname={pathname}
          />
        </div>
      </div>
    </m.header>
  )
}
