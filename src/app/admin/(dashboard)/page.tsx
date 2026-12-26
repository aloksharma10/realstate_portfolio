import type { Metadata } from "next"
import Link from "next/link"
import { cn } from "cn"
import { ArrowRight, BadgeCheck, Building2, FilePen, Globe, Inbox, KeyRound, Plus } from "lucide-react"

import { AdminHeader, Panel, PublishBadge, StatusBadge, Thumb } from "@/components/admin/admin-ui"
import { CountUp } from "@/components/motion/count-up"
import { Button } from "@/components/ui/button"
import { getDashboard } from "@/lib/data/admin"
import { formatDate, formatLocation, formatPrice } from "@/lib/format"

export const metadata: Metadata = { title: "Dashboard" }

export default async function DashboardPage() {
  const { email, counts, recentProperties, recentEnquiries } = await getDashboard()

  const stats = [
    { label: "Total listings", value: counts.total, href: "/admin/properties", icon: Building2 },
    { label: "Published", value: counts.published, href: "/admin/properties?show=published", icon: Globe },
    { label: "Drafts", value: counts.drafts, href: "/admin/properties?show=draft", icon: FilePen },
    { label: "Sold", value: counts.sold, href: "/admin/properties?show=sold", icon: BadgeCheck },
    { label: "Rented", value: counts.rented, href: "/admin/properties?show=rented", icon: KeyRound },
    { label: "New enquiries", value: counts.newEnquiries, href: "/admin/enquiries", icon: Inbox, highlight: counts.newEnquiries > 0 },
  ]

  return (
    <>
      <AdminHeader
        title="Dashboard"
        description={email ? `Signed in as ${email}` : undefined}
        actions={
          <Button asChild size="lg">
            <Link href="/admin/properties/new">
              <Plus aria-hidden />
              Add property
            </Link>
          </Button>
        }
      />

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {stats.map(({ label, value, href, icon: Icon, highlight }) => (
          <li key={label}>
            <Link
              href={href}
              className={cn(
                "group flex h-full flex-col justify-between gap-4 rounded-xl border bg-card p-4 shadow-soft transition-[box-shadow,border-color] hover:border-primary/25 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none sm:p-5",
                highlight && "border-gold/70"
              )}
            >
              <span className="flex items-center justify-between text-sm text-muted-foreground">
                {label}
                <Icon className={cn("size-4", highlight ? "text-gold-ink" : "text-muted-foreground/70")} aria-hidden />
              </span>
              <CountUp value={String(value)} className="font-display text-4xl leading-none text-primary tabular-nums" />
            </Link>
          </li>
        ))}
      </ul>

      {/* grid-cols-1, not a bare grid: an implicit column grows to fit the longest title or message, which pushed
          the whole page wider than a phone screen. */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeading title="Recently updated" href="/admin/properties" />
          {recentProperties.length ? (
            <ul className="divide-y">
              {recentProperties.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/properties/${p.id}/edit`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <Thumb image={p.cover} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {formatPrice(p)} · {formatLocation(p)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <PublishBadge published={p.is_published} />
                      <StatusBadge status={p.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 pb-8 text-sm text-muted-foreground">
              No properties yet.{" "}
              <Link href="/admin/properties/new" className="font-medium text-primary underline-offset-4 hover:underline">
                Add your first listing
              </Link>
              .
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeading title="Latest enquiries" href="/admin/enquiries?show=all" />
          {recentEnquiries.length ? (
            <ul className="divide-y">
              {recentEnquiries.map((e) => (
                <li key={e.id} className="px-5 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="flex items-center gap-2 truncate font-medium">
                      {e.status === "new" ? <span className="size-2 shrink-0 rounded-full bg-gold" aria-label="New" /> : null}
                      {e.name}
                    </p>
                    <time dateTime={e.created_at} className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(e.created_at)}
                    </time>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {e.property ? e.property.title : "General enquiry"}
                    {e.message ? ` — ${e.message}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-8 text-sm text-muted-foreground">
              No enquiries yet. Messages from the contact form and property pages will appear here.
            </p>
          )}
        </Panel>
      </div>
    </>
  )
}

function PanelHeading({ title, href }: { title: string; href: string }) {
  return (
    <div className="flex items-center justify-between px-5 pt-5 pb-3">
      <h2 className="text-sm font-semibold tracking-wide text-primary uppercase">{title}</h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        View all <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  )
}
