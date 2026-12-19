import { Suspense } from "react"

import { PropertyBrowser, ResultsArea } from "@/components/properties/property-browser"
import { PropertyGrid } from "@/components/properties/property-grid"
import { Pagination } from "@/components/properties/pagination"
import { EmptyResults } from "@/components/properties/empty-state"
import { GridSkeleton } from "@/components/properties/skeletons"
import { PageHeader } from "@/components/website/page-header"
import { PAGE_SIZE } from "@/lib/constants"
import { getCities, searchProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { pageMetadata } from "@/lib/seo"
import { filtersToQuery, parseFilters } from "@/lib/validations/filters"
import { whatsappUrl } from "@/lib/whatsapp"

export const metadata = pageMetadata({
  title: "Properties for Sale & Rent",
  description: "Browse apartments, villas, houses, plots and commercial spaces — filter by location, type, budget and availability.",
  path: "/properties",
})

export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <>
      <PageHeader
        eyebrow="Our portfolio"
        title="Properties for sale and rent"
        description="Every listing is personally verified by our team. Filter by location, budget and property type."
        crumbs={[{ name: "Home", href: "/" }, { name: "Properties" }]}
      />
      {/* searchParams are request data: read them inside Suspense so the page shell stays static. */}
      <Suspense fallback={<GridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function Results({ searchParams }: Pick<PageProps<"/properties">, "searchParams">) {
  const filters = parseFilters(await searchParams)
  const [{ items, total }, cities, settings] = await Promise.all([searchProperties(filters), getCities(), getSiteSettings()])
  const totalPages = Math.ceil(total / PAGE_SIZE)
  const wa = whatsappUrl(settings.whatsapp_number, "Hello, I'm looking for a property. My requirements are: ")

  return (
    <PropertyBrowser filters={filters} cities={cities} total={total}>
      <ResultsArea>
        <div className="container-page pt-10 pb-24">
          {items.length ? (
            <>
              <PropertyGrid key={filtersToQuery(filters)} properties={items} immediate />
              <Pagination
                page={filters.page}
                totalPages={totalPages}
                hrefFor={(page) => `/properties${filtersToQuery({ ...filters, page })}`}
              />
            </>
          ) : (
            <EmptyResults whatsappHref={wa} />
          )}
        </div>
      </ResultsArea>
    </PropertyBrowser>
  )
}
