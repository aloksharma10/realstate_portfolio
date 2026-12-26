import { cn } from "cn"
import { LISTING_TYPE_LABELS, STATUS_LABELS, type ListingType, type PropertyStatus } from "@/lib/constants"

export function FeaturedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm bg-gold px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.16em] text-gold-foreground uppercase",
        className
      )}
    >
      Featured
    </span>
  )
}

export function ListingBadge({ type, className }: { type: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm bg-white/90 px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.16em] text-primary uppercase backdrop-blur-sm",
        className
      )}
    >
      {LISTING_TYPE_LABELS[type as ListingType] ?? type}
    </span>
  )
}

/** SOLD / RENTED marker — available listings show nothing. */
export function StatusRibbon({ status, className }: { status: string; className?: string }) {
  if (status === "available") return null
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm bg-primary px-3 py-1 text-[0.65rem] font-semibold tracking-[0.2em] text-primary-foreground uppercase",
        className
      )}
    >
      {STATUS_LABELS[status as PropertyStatus] ?? status}
    </span>
  )
}
