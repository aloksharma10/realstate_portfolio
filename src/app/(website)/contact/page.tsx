import { Mail, MapPin, Phone, ExternalLink, type LucideIcon } from "lucide-react"

import { Reveal } from "@/components/motion/reveal"
import { ModernContact } from "@/components/modern/contact"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { Questions } from "@/components/website/home-sections"
import { PageHeader } from "@/components/website/page-header"
import { getSiteSettings } from "@/lib/data/settings"
import { pageMetadata } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export async function generateMetadata() {
  const s = await getSiteSettings()
  return pageMetadata({
    title: "Contact Us",
    description: `Get in touch with ${s.company_name} by phone, WhatsApp or email — or send us an enquiry.`,
    path: "/contact",
  })
}

export default async function ContactPage() {
  if (IS_MODERN) return <ModernContact />

  const s = await getSiteSettings()
  const wa = whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I have a question about a property.`)
  const tel = telUrl(s.phone)
  const { texts } = s.page_content.classic

  const channels: { icon: LucideIcon | typeof WhatsAppIcon; label: string; value: string; href?: string; external?: boolean }[] = [
    ...(s.phone && tel ? [{ icon: Phone, label: "Call us", value: s.phone, href: tel }] : []),
    ...(s.whatsapp_number && wa ? [{ icon: WhatsAppIcon, label: "WhatsApp", value: s.whatsapp_number, href: wa, external: true }] : []),
    ...(s.email ? [{ icon: Mail, label: "Email", value: s.email, href: `mailto:${s.email}` }] : []),
    ...(s.address ? [{ icon: MapPin, label: "Office", value: s.address }] : []),
  ]

  return (
    <>
      <PageHeader
        eyebrow={texts.contact_label}
        title={texts.contact_title}
        description={texts.contact_text || undefined}
        crumbs={[{ name: "Home", href: "/" }, { name: "Contact" }]}
      />
      <section className="py-20 md:py-28">
        <div className="container-page grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <Reveal className="space-y-8">
            <div>
              <h2 className="text-subtitle text-primary">{texts.contact_direct_title}</h2>
              <p className="mt-3 text-muted-foreground">{texts.contact_direct_text}</p>
            </div>
            {channels.length ? (
              <ul className="divide-y divide-border border-y border-border">
                {channels.map(({ icon: Icon, label, value, href, external }) => {
                  const body = (
                    <>
                      <span className="grid size-11 shrink-0 place-items-center rounded-md border border-gold/50 text-gold-ink transition-colors group-hover:bg-primary group-hover:text-gold">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs tracking-[0.14em] text-muted-foreground uppercase">{label}</span>
                        <span className="block font-medium break-words whitespace-pre-line text-foreground">{value}</span>
                      </span>
                    </>
                  )
                  return (
                    <li key={label}>
                      {href ? (
                        <a
                          href={href}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="group flex items-center gap-4 py-5 transition-colors hover:text-primary"
                        >
                          {body}
                        </a>
                      ) : (
                        <div className="group flex items-center gap-4 py-5">{body}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">Contact details will appear here soon. Meanwhile, please use the form.</p>
            )}
            {s.office_maps_url ? (
              <a
                href={s.office_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-primary underline-offset-4 hover:underline"
              >
                Get directions on Google Maps <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ) : null}
          </Reveal>
          <Reveal className="rounded-lg border border-border bg-card p-6 shadow-soft sm:p-10">
            <h2 className="text-subtitle text-primary">{texts.contact_form_title}</h2>
            <p className="mt-2 mb-8 text-sm text-muted-foreground">{texts.contact_form_text}</p>
            <EnquiryForm whatsappHref={wa} defaultMessage="" />
          </Reveal>
        </div>
      </section>
      <Questions texts={texts} items={s.page_content.classic.faqs} />
    </>
  )
}
