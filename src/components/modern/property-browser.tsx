"use client"

import { useState } from "react"
import { SlidersHorizontal } from "lucide-react"

import {
  FilterChips,
  FilterFields,
  PendingContext,
  SearchBox,
  SortSelect,
  activeChips,
  useFilterNavigation,
  type PropertyBrowserProps,
} from "@/components/properties/property-browser"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { cn } from "@/lib/utils"

/** Same filters and URL behaviour as PropertyBrowser, laid out as a left sidebar with results beside it. */
export function ModernPropertyBrowser({ filters, cities, total, children }: PropertyBrowserProps) {
  const { apply, clear, pending } = useFilterNavigation(filters)
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeCount = activeChips(filters).length
  const noun = total === 1 ? "property" : "properties"

  return (
    <PendingContext.Provider value={pending}>
      <div className="container-page grid items-start gap-8 pt-8 pb-16 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10 lg:pb-24">
        <aside aria-label="Filters" className="sticky top-[calc(var(--header-height)+1.5rem)] hidden rounded-2xl border p-5 lg:block">
          <h2 className="mb-4 text-lg font-semibold">Filters</h2>
          <div className="grid gap-4">
            <FilterFields filters={filters} cities={cities} onChange={apply} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex gap-2">
            <SearchBox key={filters.q ?? ""} initial={filters.q ?? ""} onSearch={(q) => apply({ q: q || undefined })} />
            <Button
              variant="outline"
              size="lg"
              className="lg:hidden"
              icon={SlidersHorizontal}
              onClick={() => setMobileOpen(true)}
              aria-label={`Filters${activeCount ? ` (${activeCount} active)` : ""}`}
            >
              Filters{activeCount ? ` (${activeCount})` : ""}
            </Button>
          </div>
          <div className="mt-4 mb-6 flex flex-wrap items-center gap-2">
            <p className={cn("mr-auto text-sm text-muted-foreground", activeCount > 0 && "max-sm:basis-full")} aria-live="polite">
              <span className="font-semibold text-foreground">{total}</span> {noun}
              {filters.city ? ` in ${filters.city}` : ""}
            </p>
            <FilterChips filters={filters} onChange={apply} onClear={clear} />
            <SortSelect filters={filters} onChange={apply} />
          </div>
          {children}
        </div>
      </div>

      <Modal open={mobileOpen} onOpenChange={setMobileOpen} title="Filter properties">
        <div className="grid gap-4 px-6 pt-4 pb-6">
          <FilterFields filters={filters} cities={cities} onChange={apply} />
          <Button size="lg" className="mt-2 w-full" onClick={() => setMobileOpen(false)} isLoading={pending}>
            Show {total} {noun}
          </Button>
        </div>
      </Modal>
    </PendingContext.Provider>
  )
}
