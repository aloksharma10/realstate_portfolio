import type { Metadata } from "next"
import Link from "next/link"
import { cn } from "cn"
import { ArrowDownUp, Building2, Plus, Search } from "lucide-react"

import { AdminHeader, DemoBadge, Panel, StatusBadge, Thumb } from "@/components/admin/admin-ui"
import { PropertyRowMenu, PublishSwitch, RemoveDemoButton } from "@/components/admin/property-row-actions"
import { Pagination } from "@/components/properties/pagination"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ADMIN_PAGE_SIZE, LISTING_TYPE_LABELS, PROPERTY_TYPE_LABELS, type ListingType, type PropertyType } from "@/lib/constants"
import { countDemoProperties, getAdminProperties, parseAdminListParams, type AdminPropertyView } from "@/lib/data/admin"
import { formatDate, formatLocation, formatPrice } from "@/lib/format"

export const metadata: Metadata = { title: "Properties" }

const VIEWS: { value: AdminPropertyView; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "sold", label: "Sold" },
  { value: "rented", label: "Rented" },
]

export default async function AdminPropertiesPage({ searchParams }: PageProps<"/admin/properties">) {
  const params = parseAdminListParams(await searchParams)
  const [{ items, total }, demoCount] = await Promise.all([getAdminProperties(params), countDemoProperties()])
  const totalPages = Math.ceil(total / ADMIN_PAGE_SIZE)

  const href = (over: Partial<typeof params>) => {
    const next = { ...params, ...over }
    const qs = new URLSearchParams()
    if (next.q) qs.set("q", next.q)
    if (next.show !== "all") qs.set("show", next.show)
    if (next.page > 1) qs.set("page", String(next.page))
    const s = qs.toString()
    return `/admin/properties${s ? `?${s}` : ""}`
  }

  return (
    <>
      <AdminHeader
        title="Properties"
        description={`${total} ${total === 1 ? "listing" : "listings"}${params.show !== "all" || params.q ? " match" : ""}`}
        actions={
          <>
            {demoCount > 0 ? <RemoveDemoButton count={demoCount} /> : null}
            <Button asChild size="lg" variant="outline">
              <Link href="/admin/properties/arrange">
                <ArrowDownUp aria-hidden />
                Arrange order
              </Link>
            </Button>
            <Button asChild size="lg">
              <Link href="/admin/properties/new">
                <Plus aria-hidden />
                Add property
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter properties" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {VIEWS.map((v) => {
            const active = params.show === v.value
            return (
              <Link
                key={v.value}
                href={href({ show: v.value, page: 1 })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                  active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40"
                )}
              >
                {v.label}
              </Link>
            )
          })}
        </nav>
        {/* Plain GET form: works without JavaScript and keeps the search in the URL. */}
        <form action="/admin/properties" role="search" className="relative md:w-72">
          {params.show !== "all" ? <input type="hidden" name="show" value={params.show} /> : null}
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={params.q}
            placeholder="Search title, locality, city"
            aria-label="Search properties"
            className="pl-9"
          />
        </form>
      </div>

      <Panel className="overflow-hidden">
        {items.length ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Property</TableHead>
                <TableHead className="hidden md:table-cell">Price</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
                <TableHead>Live</TableHead>
                <TableHead className="w-12 pr-5">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => (
                <TableRow key={p.id}>
                  {/* w-full + max-w-0: this column takes whatever width is left and its text truncates, so the Live switch
                      and the actions menu stay on screen on phones and tablets instead of behind a sideways scroll. */}
                  <TableCell className="w-full max-w-0 pl-5">
                    <div className="flex items-center gap-3">
                      <Thumb image={p.cover} className="hidden w-20 sm:block" />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/properties/${p.id}/edit`}
                          className="block truncate font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {p.title}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {PROPERTY_TYPE_LABELS[p.property_type as PropertyType]} ·{" "}
                          {LISTING_TYPE_LABELS[p.listing_type as ListingType]} · {formatLocation(p)}
                        </p>
                        <p className="text-xs text-muted-foreground md:hidden">{formatPrice(p)}</p>
                        <div className="mt-1 flex flex-wrap gap-1 empty:hidden">
                          <StatusBadge status={p.status} />
                          {p.is_featured ? (
                            <span className="text-[0.7rem] font-medium tracking-wide text-gold-ink uppercase">Featured</span>
                          ) : null}
                          <DemoBadge slug={p.slug} />
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap tabular-nums md:table-cell">{formatPrice(p)}</TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                    {formatDate(p.updated_at)}
                  </TableCell>
                  <TableCell>
                    <PublishSwitch id={p.id} title={p.title} published={p.is_published} hasPhotos={p.cover !== null} />
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <PropertyRowMenu id={p.id} title={p.title} slug={p.slug} published={p.is_published} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Building2 className="mb-4 size-10 text-muted-foreground/60" aria-hidden />
            {params.q || params.show !== "all" ? (
              <>
                <p className="font-medium">No properties match.</p>
                <Link href="/admin/properties" className="mt-2 text-sm text-primary underline-offset-4 hover:underline">
                  Clear search and filters
                </Link>
              </>
            ) : (
              <>
                <p className="font-medium">No properties yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Add your first listing — you can save it as a draft and publish later.</p>
                <Button asChild className="mt-5">
                  <Link href="/admin/properties/new">
                    <Plus aria-hidden /> Add property
                  </Link>
                </Button>
              </>
            )}
          </div>
        )}
      </Panel>

      <Pagination page={params.page} totalPages={totalPages} hrefFor={(page) => href({ page })} className="mt-8" />
    </>
  )
}
