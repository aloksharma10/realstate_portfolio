import { cn } from "cn"
import { BedDouble, Bath, Maximize2 } from "lucide-react"
import { formatArea } from "@/lib/format"

type Props = {
  bedrooms: number | null
  bathrooms: number | null
  area: number | null
  area_unit: string
  className?: string
}

/** Beds · baths · area with icons; items without a value are simply left out. */
export function PropertySpecs({ bedrooms, bathrooms, area, area_unit, className }: Props) {
  const items = [
    bedrooms !== null ? { icon: BedDouble, label: `${bedrooms} ${bedrooms === 1 ? "Bed" : "Beds"}` } : null,
    bathrooms !== null ? { icon: Bath, label: `${bathrooms} ${bathrooms === 1 ? "Bath" : "Baths"}` } : null,
    formatArea(area, area_unit) ? { icon: Maximize2, label: formatArea(area, area_unit) as string } : null,
  ].filter((x) => x !== null)

  if (!items.length) return null
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.8rem] text-muted-foreground", className)}>
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <Icon className="size-3.5 text-gold-ink" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  )
}
