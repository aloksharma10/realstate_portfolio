import type { Metadata } from "next"
import Link from "next/link"
import { cn } from "cn"
import { Inbox, Mail, Phone } from "lucide-react"

import { AdminHeader, Panel } from "@/components/admin/admin-ui"
import { EnquiryActions } from "@/components/admin/enquiry-actions"
import { Pagination } from "@/components/properties/pagination"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { Button } from "@/components/ui/button"
import { ADMIN_PAGE_SIZE } from "@/lib/constants"
import { getAllSiteSettings, getEnquiries, parseEnquiryParams, type AdminEnquiry } from "@/lib/data/admin"
import { formatDateTime } from "@/lib/format"
import { SITES, type SiteKey } from "@/lib/site"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export const metadata: Metadata = { title: "Enquiries" }

const VIEWS = [
  { value: "new", label: "New" },
  { value: "handled", label: "Handled" },
  { value: "all", label: "All" },
] as const

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const params = parseEnquiryParams(await searchParams)
  const [{ items, total }, sites] = await Promise.all([getEnquiries(params), getAllSiteSettings()])
  const twoSites = Object.keys(sites).length > 1
  const totalPages = Math.ceil(total / ADMIN_PAGE_SIZE)
  const href = (show: string, page = 1) => `/admin/enquiries?show=${show}${page > 1 ? `&page=${page}` : ""}`

  return (
    <>
      <AdminHeader
        title="Enquiries"
        description="Messages from the contact form and property pages. Reply by phone or WhatsApp, then mark them handled."
      />

      <nav aria-label="Filter enquiries" className="mb-4 flex gap-1">
        {VIEWS.map((v) => {
          const active = params.show === v.value
          return (
            <Link
              key={v.value}
              href={href(v.value)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40"
              )}
            >
              {v.label}
              {active ? <span className="ml-1.5 opacity-80">({total})</span> : null}
            </Link>
          )
        })}
      </nav>

      {items.length ? (
        <ul className="space-y-3">
          {items.map((e) => (
            <EnquiryCard
              key={e.id}
              enquiry={e}
              company={sites[e.site as SiteKey]?.company_name ?? SITES[e.site as SiteKey].name}
              showCompany={twoSites}
            />
          ))}
        </ul>
      ) : (
        <Panel className="flex flex-col items-center px-6 py-16 text-center">
          <Inbox className="mb-4 size-10 text-muted-foreground/60" aria-hidden />
          <p className="font-medium">{params.show === "new" ? "You are all caught up" : "No enquiries here"}</p>
          <p className="mt-1 text-sm text-muted-foreground">New messages from visitors will appear here.</p>
        </Panel>
      )}

      <Pagination page={params.page} totalPages={totalPages} hrefFor={(page) => href(params.show, page)} className="mt-8" />
    </>
  )
}

/** Replies go out in the name of the website the visitor wrote to. */
function EnquiryCard({ enquiry: e, company, showCompany }: { enquiry: AdminEnquiry; company: string; showCompany: boolean }) {
  const about = e.property ? `your enquiry about "${e.property.title}"` : "your enquiry"
  const wa = whatsappUrl(e.phone, `Hello ${e.name}, thank you for ${about} with ${company}. `)
  const tel = telUrl(e.phone)
  const isNew = e.status === "new"

  return (
    <li>
      {/* wrap-anywhere: a long email address or pasted link must wrap instead of widening the page on a phone. */}
      <Panel className={cn("p-4 wrap-anywhere sm:p-5", isNew && "border-l-4 border-l-gold")}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div>
            <p className="font-medium">
              {e.name}
              {isNew ? <span className="ml-2 align-middle text-[0.7rem] font-semibold tracking-wide text-gold-ink uppercase">New</span> : null}
            </p>
            <p className="text-sm text-muted-foreground">
              {e.property ? (
                <>
                  About{" "}
                  <Link href={`/admin/properties/${e.property.id}/edit`} className="text-primary underline-offset-4 hover:underline">
                    {e.property.title}
                  </Link>
                </>
              ) : (
                "General enquiry"
              )}
              {showCompany ? ` · via ${company}` : null}
            </p>
          </div>
          <time dateTime={e.created_at} className="text-xs text-muted-foreground">
            {formatDateTime(e.created_at)}
          </time>
        </div>

        {e.message ? <p className="mt-3 text-sm whitespace-pre-line">{e.message}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Phone className="size-3.5" aria-hidden /> {e.phone}
          </span>
          {e.email ? (
            <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1.5 text-primary underline-offset-4 hover:underline">
              <Mail className="size-3.5" aria-hidden /> {e.email}
            </a>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
          {wa ? (
            <Button asChild size="sm" variant="whatsapp">
              <a href={wa} target="_blank" rel="noreferrer">
                <WhatsAppIcon className="size-3.5" /> Reply on WhatsApp
              </a>
            </Button>
          ) : null}
          {tel ? (
            <Button asChild size="sm" variant="outline">
              <a href={tel}>
                <Phone aria-hidden /> Call
              </a>
            </Button>
          ) : null}
          <div className="ml-auto flex items-center gap-1">
            <EnquiryActions id={e.id} name={e.name} status={e.status} />
          </div>
        </div>
      </Panel>
    </li>
  )
}
