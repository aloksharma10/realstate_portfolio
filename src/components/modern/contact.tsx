import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react"

import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { getSiteSettings } from "@/lib/data/settings"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { CheckList, Faq } from "./sections"
import { PageIntro } from "./ui"

export async function ModernContact() {
  const s = await getSiteSettings()
  const wa = whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I have a question about a property.`)
  const tel = telUrl(s.phone)
  const c = s.page_content.modern
  const checklists = [
    { title: c.texts.contact_buyers_title, items: c.tell_us },
    { title: c.texts.contact_owners_title, items: c.owners_tell_us },
  ].filter((l) => l.items.length)

  const channels: { icon: LucideIcon | typeof WhatsAppIcon; label: string; value: string; href?: string }[] = [
    ...(s.phone && tel ? [{ icon: Phone, label: "Call", value: s.phone, href: tel }] : []),
    ...(s.whatsapp_number && wa ? [{ icon: WhatsAppIcon, label: "WhatsApp", value: s.whatsapp_number, href: wa }] : []),
    ...(s.email ? [{ icon: Mail, label: "Email", value: s.email, href: `mailto:${s.email}` }] : []),
    ...(s.address ? [{ icon: MapPin, label: "Office", value: s.address, href: s.office_maps_url ?? undefined }] : []),
  ]

  return (
    <>
      <PageIntro title={c.texts.contact_title} description={c.texts.contact_text} crumb="Contact" />
      <div className="container-page grid items-start gap-10 pt-10 pb-16 md:pb-24 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="space-y-10">
          {channels.length ? (
            <ul className="grid gap-3">
              {channels.map(({ icon: Icon, label, value, href }) => {
                const body = (
                  <>
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm text-muted-foreground">{label}</span>
                      <span className="block font-medium break-words whitespace-pre-line">{value}</span>
                    </span>
                  </>
                )
                const row = "flex items-center gap-4 rounded-2xl border p-4"
                return (
                  <li key={label}>
                    {href ? (
                      <a
                        href={href}
                        {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className={`${row} transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none`}
                      >
                        {body}
                      </a>
                    ) : (
                      <div className={row}>{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : null}
          {checklists.map((l) => (
            <div key={l.title}>
              <h2 className="text-lg font-semibold">{l.title}</h2>
              <CheckList items={l.items} className="mt-3 text-muted-foreground" />
            </div>
          ))}
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-lift sm:p-8">
          <h2 className="text-2xl font-bold tracking-tight">{c.texts.contact_form_title}</h2>
          <p className="mt-1.5 mb-6 text-sm text-muted-foreground">{c.texts.contact_form_text}</p>
          <EnquiryForm whatsappHref={wa} />
        </div>
      </div>
      <Faq c={c} contactLink={false} />
    </>
  )
}
