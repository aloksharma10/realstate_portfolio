import { Stagger, StaggerItem } from "@/components/motion/reveal"
import type { PropertyCard as PropertyCardData } from "@/types"
import { PropertyCard } from "./property-card"

/** Responsive grid with a staggered entrance. Give it a React `key` (e.g. the query string) to replay the stagger when results change. */
export function PropertyGrid({
  properties,
  immediate = false,
}: {
  properties: PropertyCardData[]
  immediate?: boolean
}) {
  return (
    <Stagger as="ul" immediate={immediate} className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
      {properties.map((p) => (
        <StaggerItem as="li" key={p.id}>
          <PropertyCard property={p} />
        </StaggerItem>
      ))}
    </Stagger>
  )
}
