import Link from "next/link"
import { cacheLife, cacheTag } from "next/cache"

import { SOCIAL_LABELS } from "@/components/website/site-footer"
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/constants"
import { getSiteSettings } from "@/lib/data/settings"
import { guidePath } from "@/lib/validations/content"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { ModernLogo } from "./ui"

export async function ModernFooter() {
  "use cache"
  cacheLife("content")
  cacheTag("settings")

  const s = await getSiteSettings()
  const c = s.page_content.modern
  const guides = c.show.guides ? c.guides.slice(0, 7) : []
  const tel = telUrl(s.phone)
  const wa = whatsappUrl(s.whatsapp_number)
  const socials = Object.entries(s.social_links) as [keyof typeof SOCIAL_LABELS, string][]

  return (
    <footer className="border-t bg-secondary/60">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.5fr_1.1fr]">
        <div className="max-w-xs space-y-4">
          <ModernLogo name={s.company_name} logoPath={s.logo_path} />
          <p className="text-sm leading-relaxed text-muted-foreground">{c.texts.footer_text}</p>
          {s.address ? <p className="text-sm whitespace-pre-line text-muted-foreground">{s.address}</p> : null}
          {socials.length ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {socials.map(([key, url]) => (
                <FooterLink key={key} href={url} external>
                  {SOCIAL_LABELS[key]}
                </FooterLink>
              ))}
            </ul>
          ) : null}
        </div>
        <Column title="Property types">
          {PROPERTY_TYPES.map((type) => (
            <FooterLink key={type} href={`/properties?type=${type}`}>
              {PROPERTY_TYPE_LABELS[type]}
            </FooterLink>
          ))}
        </Column>
        {guides.length || c.show.loan ? (
          <Column title="Guides and tools">
            {guides.map((g) => (
              <FooterLink key={g.slug} href={guidePath(g.slug)}>
                {g.title}
              </FooterLink>
            ))}
            {c.show.loan ? <FooterLink href="/#emi-calculator">EMI calculator</FooterLink> : null}
          </Column>
        ) : null}
        <Column title="Company">
          {tel ? <FooterLink href={tel}>{s.phone}</FooterLink> : null}
          {wa ? (
            <FooterLink href={wa} external>
              WhatsApp
            </FooterLink>
          ) : null}
          {s.email ? <FooterLink href={`mailto:${s.email}`}>{s.email}</FooterLink> : null}
          <FooterLink href="/contact">Send an enquiry</FooterLink>
          <FooterLink href="/properties?listing=sale">Buy</FooterLink>
          <FooterLink href="/properties?listing=rent">Rent</FooterLink>
          <FooterLink href="/about">About us</FooterLink>
        </Column>
      </div>
      <div className="container-page">
        <div className="flex flex-col gap-1 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {s.company_name}
          </p>
          <p>{c.texts.footer_note}</p>
        </div>
      </div>
    </footer>
  )
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <ul className="space-y-1.5">{children}</ul>
    </div>
  )
}

function FooterLink({ href, external, children }: { href: string; external?: boolean; children: React.ReactNode }) {
  const className =
    "inline-block rounded-sm py-0.5 text-sm break-words text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
  return (
    <li>
      {href.startsWith("/") ? (
        <Link href={href} className={className}>
          {children}
        </Link>
      ) : (
        <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {children}
        </a>
      )}
    </li>
  )
}
