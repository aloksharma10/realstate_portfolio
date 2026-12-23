import { cn } from "cn"
import { Breadcrumbs } from "@/components/website/page-header"
import { LogoImage } from "@/components/shared/logo"
import { LISTING_TYPE_LABELS, STATUS_LABELS, type ListingType, type PropertyStatus } from "@/lib/constants"

/** Uploaded logo if there is one; otherwise a bold wordmark with a filled monogram. */
export function ModernLogo({ name, logoPath }: { name: string; logoPath: string | null }) {
  if (logoPath) return <LogoImage name={name} logoPath={logoPath} />
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="grid size-9 place-items-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">
        {name.charAt(0)}
      </span>
      <span className="text-lg leading-none font-bold tracking-tight text-foreground">{name}</span>
    </span>
  )
}

/** Opening block of the inner pages: breadcrumb, title, one line of help. */
export function PageIntro({
  title,
  description,
  crumb,
}: {
  title: React.ReactNode
  description?: string
  crumb: string
}) {
  return (
    <div className="container-page pt-8 md:pt-10">
      <Breadcrumbs crumbs={[{ name: "Home", href: "/" }, { name: crumb }]} />
      <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-bold tracking-[-0.03em] md:text-5xl">{title}</h1>
      {description ? <p className="mt-3 max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p> : null}
    </div>
  )
}

export function SectionTitle({
  id,
  title,
  description,
  action,
}: {
  id: string
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-10">
      <div className="max-w-2xl">
        <h2 id={id} className="text-3xl leading-tight font-bold tracking-[-0.025em] md:text-4xl">
          {title}
        </h2>
        {description ? <p className="mt-2 text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

/** "For rent", "Sold"… A sold or rented listing says only that: how it was offered no longer matters. */
export function ListingPill({ listingType, status, className }: { listingType: string; status: string; className?: string }) {
  const available = status === "available"
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
        available ? "bg-white text-foreground" : "bg-foreground text-white",
        className
      )}
    >
      {available ? LISTING_TYPE_LABELS[listingType as ListingType] : STATUS_LABELS[status as PropertyStatus]}
    </span>
  )
}
