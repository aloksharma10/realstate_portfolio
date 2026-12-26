import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"
import { ArrowLeft, ImageOff } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { DEMO_SLUG_PREFIX, STATUS_LABELS, type PropertyStatus } from "@/lib/constants"
import { SITE_KEYS, type SiteKey } from "@/lib/site"
import { storageUrl } from "@/lib/supabase/env"
import type { PropertyImage } from "@/types"

export function AdminHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <div className="mb-8">
      {back ? (
        <Link
          href={back.href}
          className="mb-3 inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight text-primary sm:text-4xl">{title}</h1>
          {description ? <p className="mt-1.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}

export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("rounded-xl border bg-card shadow-soft", className)} {...props} />
}

export function Thumb({ image, className }: { image: PropertyImage | null; className?: string }) {
  const src = storageUrl(image?.storage_path)
  return (
    <div className={cn("relative aspect-4/3 w-16 shrink-0 overflow-hidden rounded-md bg-muted", className)}>
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="96px"
          className="object-cover"
          placeholder={image?.blur_data_url ? "blur" : "empty"}
          blurDataURL={image?.blur_data_url ?? undefined}
        />
      ) : (
        <ImageOff className="absolute inset-0 m-auto size-4 text-muted-foreground" aria-label="No photo yet" />
      )}
    </div>
  )
}

export function PublishBadge({ published }: { published: boolean }) {
  return published ? (
    <Badge className="bg-success/10 text-success">Published</Badge>
  ) : (
    <Badge variant="outline" className="text-muted-foreground">
      Draft
    </Badge>
  )
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "available") return null
  return <Badge variant="secondary">{STATUS_LABELS[status as PropertyStatus] ?? status}</Badge>
}

export function DemoBadge({ slug }: { slug: string }) {
  if (!slug.startsWith(DEMO_SLUG_PREFIX)) return null
  return (
    <Badge variant="outline" className="border-gold/60 text-gold-ink" title="Sample listing — remove before going live">
      Demo
    </Badge>
  )
}

/** The websites as pills. Plain links on purpose: a full page load triggers the browser's "unsaved changes" warning. */
export function SitePicker({
  path,
  current,
  settings,
  children,
}: {
  path: string
  current: SiteKey
  settings: Partial<Record<SiteKey, { company_name: string }>>
  children?: React.ReactNode
}) {
  return (
    <nav aria-label="Choose a website" className="mb-6">
      <ul className="flex flex-wrap gap-1">
        {SITE_KEYS.map((key) => (
          <li key={key}>
            <a
              href={`${path}?site=${key}`}
              aria-current={key === current ? "page" : undefined}
              className={cn(
                "block rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                key === current ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40"
              )}
            >
              {settings[key]?.company_name || "Second website (not set up yet)"}
            </a>
          </li>
        ))}
      </ul>
      {children ? <p className="mt-2.5 text-xs text-muted-foreground">{children}</p> : null}
    </nav>
  )
}
