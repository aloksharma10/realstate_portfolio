"use client"

import { createContext, useContext, useRef, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "cn"
import { Search, SlidersHorizontal, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Modal } from "@/components/ui/modal"
import {
  LISTING_TYPE_LABELS,
  PRICE_PRESETS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  SORTS,
  SORT_LABELS,
  STATUSES,
  STATUS_LABELS,
  type ListingType,
} from "@/lib/constants"
import { formatPriceShort } from "@/lib/format"
import { filtersToQuery, type PropertyFilters } from "@/lib/validations/filters"

export const PendingContext = createContext(false)

/** Dims the server-rendered results while a filter change is loading. */
export function ResultsArea({ children }: { children: React.ReactNode }) {
  const pending = useContext(PendingContext)
  return (
    <div
      aria-busy={pending}
      className={cn("transition-opacity duration-300", pending && "pointer-events-none opacity-60")}
    >
      {children}
    </div>
  )
}

export type PropertyBrowserProps = {
  filters: PropertyFilters
  cities: string[]
  total: number
  children: React.ReactNode
}

/**
 * Filters live in the URL: every change navigates to /properties?… inside a transition, the server
 * re-queries the database, and the old results stay visible (dimmed) until the new ones arrive.
 */
export function useFilterNavigation(filters: PropertyFilters) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  function apply(patch: Partial<PropertyFilters>) {
    const next = { ...filters, ...patch, page: patch.page ?? 1 }
    // Price bands differ between sale and rent; drop a price that no longer fits the new listing type.
    if (patch.listing !== undefined && patch.listing !== filters.listing) {
      next.min = undefined
      next.max = undefined
    }
    startTransition(() => router.push(`${pathname}${filtersToQuery(next)}`, { scroll: false }))
  }
  const clear = () => startTransition(() => router.push(pathname, { scroll: false }))
  return { apply, clear, pending }
}

export function PropertyBrowser({ filters, cities, total, children }: PropertyBrowserProps) {
  const { apply, clear, pending } = useFilterNavigation(filters)
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeCount = activeChips(filters).length

  return (
    <PendingContext.Provider value={pending}>
      <div className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
        <div className="container-page flex flex-col gap-3 py-4">
          <div className="flex items-center gap-2">
            <SearchBox key={filters.q ?? ""} initial={filters.q ?? ""} onSearch={(q) => apply({ q: q || undefined })} />
            <div className="hidden items-center gap-2 lg:flex">
              <FilterFields filters={filters} cities={cities} onChange={apply} compact />
            </div>
            <Button
              variant="outline"
              size="lg"
              className="relative h-11 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={`Filters${activeCount ? ` (${activeCount} active)` : ""}`}
            >
              <SlidersHorizontal aria-hidden />
              Filters
              {activeCount ? (
                <span className="grid size-5 place-items-center rounded-full bg-gold text-[0.65rem] font-semibold text-gold-foreground">
                  {activeCount}
                </span>
              ) : null}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "property" : "properties"}
              {filters.city ? ` in ${filters.city}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <FilterChips filters={filters} onChange={apply} onClear={clear} />
              <SortSelect filters={filters} onChange={apply} />
            </div>
          </div>
        </div>
      </div>

      <Modal open={mobileOpen} onOpenChange={setMobileOpen} title="Filter properties">
        <div className="grid gap-4 px-6 pt-4 pb-6">
          <FilterFields filters={filters} cities={cities} onChange={apply} />
          <Button size="lg" className="mt-2 w-full" onClick={() => setMobileOpen(false)} isLoading={pending}>
            Show {total} {total === 1 ? "property" : "properties"}
          </Button>
        </div>
      </Modal>

      {children}
    </PendingContext.Provider>
  )
}

/** Removable chips for the active filters, with "Clear all" once there is more than one. */
export function FilterChips({
  filters,
  onChange,
  onClear,
}: {
  filters: PropertyFilters
  onChange: (patch: Partial<PropertyFilters>) => void
  onClear: () => void
}) {
  const chips = activeChips(filters)
  return (
    <>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onChange(chip.clear)}
          className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
        >
          {chip.label}
          <X className="size-3 text-muted-foreground group-hover:text-foreground" aria-hidden />
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      {chips.length > 1 ? (
        <button type="button" onClick={onClear} className="text-xs font-medium text-gold-ink underline-offset-4 hover:underline">
          Clear all
        </button>
      ) : null}
    </>
  )
}

export function SortSelect({
  filters,
  onChange,
}: {
  filters: PropertyFilters
  onChange: (patch: Partial<PropertyFilters>) => void
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="hidden sm:inline">Sort</span>
      <NativeSelect
        value={filters.sort}
        onChange={(e) => onChange({ sort: e.target.value as PropertyFilters["sort"] })}
        className="h-9 text-xs"
        aria-label="Sort properties"
      >
        {SORTS.map((s) => (
          <option key={s} value={s}>
            {SORT_LABELS[s]}
          </option>
        ))}
      </NativeSelect>
    </label>
  )
}

export function SearchBox({ initial, onSearch }: { initial: string; onSearch: (q: string) => void }) {
  const [value, setValue] = useState(initial)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  return (
    <form
      role="search"
      className="relative min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (timer.current) clearTimeout(timer.current)
        onSearch(value.trim())
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={value}
        onChange={(e) => {
          const v = e.target.value
          setValue(v)
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => onSearch(v.trim()), 450)
        }}
        placeholder="Search by name, locality or city"
        aria-label="Search properties"
        className="h-11 pl-10"
        maxLength={80}
      />
    </form>
  )
}

export function FilterFields({
  filters,
  cities,
  onChange,
  compact = false,
}: {
  filters: PropertyFilters
  cities: string[]
  onChange: (patch: Partial<PropertyFilters>) => void
  compact?: boolean
}) {
  // Links from the owner's own budget buttons can use other amounts: list those too, so the boxes never look empty.
  const chosen = [filters.min, filters.max].filter((p) => p !== undefined)
  const presets = [...new Set([...PRICE_PRESETS[(filters.listing ?? "sale") as ListingType], ...chosen])].sort((a, b) => a - b)
  const field = (label: string, control: React.ReactNode) =>
    compact ? (
      <label className="block w-36 xl:w-40">
        <span className="sr-only">{label}</span>
        {control}
      </label>
    ) : (
      <label className="grid gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {control}
      </label>
    )
  const num = (v: string) => (v ? Number(v) : undefined)

  return (
    <>
      {field(
        "Buy or rent",
        <NativeSelect value={filters.listing ?? ""} onChange={(e) => onChange({ listing: (e.target.value || undefined) as PropertyFilters["listing"] })}>
          <option value="">Buy or rent</option>
          <option value="sale">{LISTING_TYPE_LABELS.sale}</option>
          <option value="rent">{LISTING_TYPE_LABELS.rent}</option>
        </NativeSelect>
      )}
      {field(
        "Property type",
        <NativeSelect value={filters.type ?? ""} onChange={(e) => onChange({ type: (e.target.value || undefined) as PropertyFilters["type"] })}>
          <option value="">All types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      )}
      {field(
        "Location",
        <NativeSelect value={filters.city ?? ""} onChange={(e) => onChange({ city: e.target.value || undefined })}>
          <option value="">All locations</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>
      )}
      {field(
        "Minimum price",
        <NativeSelect value={filters.min?.toString() ?? ""} onChange={(e) => onChange({ min: num(e.target.value) })}>
          <option value="">Min price</option>
          {presets.map((p) => (
            <option key={p} value={p} disabled={filters.max !== undefined && p > filters.max}>
              {formatPriceShort(p)}
            </option>
          ))}
        </NativeSelect>
      )}
      {field(
        "Maximum price",
        <NativeSelect value={filters.max?.toString() ?? ""} onChange={(e) => onChange({ max: num(e.target.value) })}>
          <option value="">Max price</option>
          {presets.map((p) => (
            <option key={p} value={p} disabled={filters.min !== undefined && p < filters.min}>
              {formatPriceShort(p)}
            </option>
          ))}
        </NativeSelect>
      )}
      {field(
        "Availability",
        <NativeSelect value={filters.status ?? ""} onChange={(e) => onChange({ status: (e.target.value || undefined) as PropertyFilters["status"] })}>
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      )}
    </>
  )
}

export function activeChips(f: PropertyFilters): { key: string; label: string; clear: Partial<PropertyFilters> }[] {
  const chips: { key: string; label: string; clear: Partial<PropertyFilters> }[] = []
  if (f.q) chips.push({ key: "q", label: `“${f.q}”`, clear: { q: undefined } })
  if (f.listing) chips.push({ key: "listing", label: LISTING_TYPE_LABELS[f.listing], clear: { listing: undefined } })
  if (f.type) chips.push({ key: "type", label: PROPERTY_TYPE_LABELS[f.type], clear: { type: undefined } })
  if (f.city) chips.push({ key: "city", label: f.city, clear: { city: undefined } })
  if (f.min !== undefined) chips.push({ key: "min", label: `From ${formatPriceShort(f.min)}`, clear: { min: undefined } })
  if (f.max !== undefined) chips.push({ key: "max", label: `Up to ${formatPriceShort(f.max)}`, clear: { max: undefined } })
  if (f.status) chips.push({ key: "status", label: STATUS_LABELS[f.status], clear: { status: undefined } })
  return chips
}
