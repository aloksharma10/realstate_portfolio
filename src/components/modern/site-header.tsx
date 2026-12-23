"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import { Phone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { MobileNav } from "@/components/website/mobile-nav"
import { isActive } from "@/components/website/nav-links"
import { MODERN_NAV_LINKS } from "./nav-links"
import { ModernLogo } from "./ui"

type Props = {
  companyName: string
  logoPath: string | null
  whatsappHref: string | null
  phoneHref: string | null
  phoneLabel: string | null
  showGuides?: boolean
}

export function ModernHeader(props: Props) {
  return <ModernHeaderView {...props} pathname={usePathname()} />
}

/** Without the pathname hook: the Suspense fallback, so every page prerenders a header (see SiteHeaderView). */
export function ModernHeaderView({
  companyName,
  logoPath,
  whatsappHref,
  phoneHref,
  phoneLabel,
  showGuides,
  pathname,
}: Props & { pathname: string | null }) {
  const links = MODERN_NAV_LINKS.filter((l) => showGuides || l.href !== "/guides")
  const logo = <ModernLogo name={companyName} logoPath={logoPath} />
  return (
    <header className="sticky top-0 z-40 h-(--header-height) border-b bg-background/90 backdrop-blur-md">
      <div className="container-page flex h-full items-center gap-8">
        <Link
          href="/"
          aria-label={`${companyName} — home`}
          className="min-w-0 rounded-md focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          {logo}
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((link) => {
              const active = isActive(pathname, link.href)
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-full px-4 py-2 text-[0.95rem] font-medium transition-colors hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                      active && "bg-secondary text-primary"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button asChild size="lg" className="hidden rounded-full sm:inline-flex">
            {phoneHref ? (
              <a href={phoneHref}>
                <Phone aria-hidden />
                {phoneLabel}
              </a>
            ) : (
              <Link href="/contact">Contact us</Link>
            )}
          </Button>
          <MobileNav
            logo={logo}
            links={links}
            whatsappHref={whatsappHref}
            phoneHref={phoneHref}
            phoneLabel={phoneLabel}
            tone="dark"
            pathname={pathname}
          />
        </div>
      </div>
    </header>
  )
}
