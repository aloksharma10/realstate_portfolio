import Link from "next/link"
import { cacheLife, cacheTag } from "next/cache"
import { Mail, MapPin, Phone } from "lucide-react"

import { Logo } from "@/components/shared/logo"
import { BrandText } from "@/components/shared/brand-text"
import { getSiteSettings } from "@/lib/data/settings"
import { PROPERTY_TYPE_LABELS } from "@/lib/constants"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { NAV_LINKS } from "./nav-links"

const SOCIAL_LABELS = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", linkedin: "LinkedIn", x: "X" } as const

const FOOTER_TYPES = ["apartment", "villa", "independent_house", "plot", "commercial"] as const

export async function SiteFooter() {
  "use cache"
  cacheLife("days")
  cacheTag("settings")

  const s = await getSiteSettings()
  const year = new Date().getFullYear()
  const tel = telUrl(s.phone)
  const wa = whatsappUrl(s.whatsapp_number)
  const socials = Object.entries(s.social_links) as [keyof typeof SOCIAL_LABELS, string][]

  return (
    <footer className="bg-navy-deep text-white/75">
      <div className="container-page grid gap-12 py-20 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="max-w-sm space-y-5">
          <Logo name={s.company_name} logoPath={s.logo_path} tone="light" />
          {s.about_description ? (
            <p className="text-sm leading-relaxed text-white/65">
              <BrandText text={s.about_description.split("\n")[0]} name={s.company_name} />
            </p>
          ) : null}
          {socials.length ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium tracking-[0.16em] text-white/70 uppercase transition-colors hover:text-gold"
                  >
                    {SOCIAL_LABELS[key]}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <FooterColumn title="Explore">
          {NAV_LINKS.map((l) => (
            <FooterLink key={l.href} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Property types">
          {FOOTER_TYPES.map((t) => (
            <FooterLink key={t} href={`/properties?type=${t}`}>
              {PROPERTY_TYPE_LABELS[t]}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="Get in touch">
          {s.phone && tel ? (
            <li>
              <a href={tel} className="flex items-start gap-3 text-sm transition-colors hover:text-white">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                {s.phone}
              </a>
            </li>
          ) : null}
          {s.email ? (
            <li>
              <a href={`mailto:${s.email}`} className="flex items-start gap-3 text-sm break-all transition-colors hover:text-white">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                {s.email}
              </a>
            </li>
          ) : null}
          {s.address ? (
            <li className="flex items-start gap-3 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <span className="whitespace-pre-line">{s.address}</span>
            </li>
          ) : null}
          {wa ? (
            <li>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-gold hover:underline">
                Message us on WhatsApp →
              </a>
            </li>
          ) : null}
          {!s.phone && !s.email && !s.address ? <FooterLink href="/contact">Contact us</FooterLink> : null}
        </FooterColumn>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} <b className="font-bold">{s.company_name}</b>. All rights reserved.
          </p>
          <p>Prices and availability are subject to change. Please confirm details before making decisions.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-5 text-xs font-semibold tracking-[0.2em] text-gold uppercase">{title}</h2>
      <ul className="space-y-3">{children}</ul>
    </div>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li className="list-none">
      <Link href={href} className="text-sm transition-colors hover:text-white">
        {children}
      </Link>
    </li>
  )
}
