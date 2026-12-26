import "server-only"

import { z } from "zod"
import { requireAdmin } from "@/lib/auth"
import { ADMIN_PAGE_SIZE, DEMO_SLUG_PREFIX } from "@/lib/constants"
import { siteOrderColumn } from "@/lib/data/properties"
import { toSiteSettings } from "@/lib/data/settings"
import { escapeLike } from "@/lib/validations/filters"
import type { SiteKey } from "@/lib/site"
import type { EnquiryRow, PropertyDetail, PropertyImage, PropertyRow, SiteSettings } from "@/types"

/*
 * Admin reads. Never cached: they use the signed-in admin's cookie session, every function starts
 * with requireAdmin(), and RLS is the final check. Pages call these inside a <Suspense> boundary
 * (app/admin/(dashboard)/loading.tsx) because they read cookies.
 */

const IMAGE_FIELDS = "id, storage_path, alt_text, blur_data_url, width, height, sort_order"

export type AdminPropertyRow = Pick<
  PropertyRow,
  | "id"
  | "slug"
  | "title"
  | "price"
  | "listing_type"
  | "property_type"
  | "city"
  | "locality"
  | "status"
  | "is_published"
  | "is_featured"
  | "updated_at"
> & { cover: PropertyImage | null }

type RawAdminRow = Omit<AdminPropertyRow, "cover"> & { property_images: PropertyImage[] }

const ADMIN_ROW_FIELDS = `id, slug, title, price, listing_type, property_type, city, locality, status, is_published, is_featured, updated_at, property_images(${IMAGE_FIELDS})`

/** Only the cover photo is fetched; `cover === null` doubles as "has no photos yet". */
function toAdminRow({ property_images, ...rest }: RawAdminRow): AdminPropertyRow {
  return { ...rest, cover: property_images[0] ?? null }
}

export const ADMIN_PROPERTY_VIEWS = ["all", "published", "draft", "sold", "rented"] as const
export type AdminPropertyView = (typeof ADMIN_PROPERTY_VIEWS)[number]

const listParams = z.object({
  q: z.string().trim().max(80).catch(""),
  show: z.enum(ADMIN_PROPERTY_VIEWS).catch("all"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v
}

export function parseAdminListParams(sp: Record<string, string | string[] | undefined>) {
  return listParams.parse({ q: first(sp.q) ?? "", show: first(sp.show), page: first(sp.page) })
}

export async function getAdminProperties({ q, show, page }: z.output<typeof listParams>) {
  const { supabase } = await requireAdmin()
  let query = supabase.from("properties").select(ADMIN_ROW_FIELDS, { count: "exact" })

  if (q) query = query.ilike("search_text", `%${escapeLike(q.toLowerCase())}%`)
  if (show === "published") query = query.eq("is_published", true)
  if (show === "draft") query = query.eq("is_published", false)
  if (show === "sold" || show === "rented") query = query.eq("status", show)

  const from = (page - 1) * ADMIN_PAGE_SIZE
  const { data, count, error } = await query
    .order("updated_at", { ascending: false })
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .limit(1, { referencedTable: "property_images" })
    .range(from, from + ADMIN_PAGE_SIZE - 1)

  // PGRST103: page beyond the end — show an empty page rather than an error.
  if (error?.code === "PGRST103") return { items: [], total: count ?? 0 }
  if (error) throw new Error(`Could not load properties: ${error.message}`)
  return { items: (data as unknown as RawAdminRow[]).map(toAdminRow), total: count ?? 0 }
}

/** Published listings in the order the given website shows them, for Admin → Properties → Arrange order. */
export async function getArrangeList(site: SiteKey): Promise<AdminPropertyRow[]> {
  const { supabase } = await requireAdmin()
  // ponytail: loads every published listing at once; fine for one agency's portfolio (hundreds of rows).
  const { data, error } = await supabase
    .from("properties")
    .select(ADMIN_ROW_FIELDS)
    .eq("is_published", true)
    .order(siteOrderColumn(site), { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .limit(1, { referencedTable: "property_images" })
  if (error) throw new Error(`Could not load properties: ${error.message}`)
  return (data as unknown as RawAdminRow[]).map(toAdminRow)
}

export async function countDemoProperties() {
  const { supabase } = await requireAdmin()
  const { count } = await supabase
    .from("properties")
    .select("id", { count: "exact", head: true })
    .like("slug", `${DEMO_SLUG_PREFIX}%`)
  return count ?? 0
}

export async function getPropertyForEdit(id: string): Promise<PropertyDetail | null> {
  const { supabase } = await requireAdmin()
  if (!z.uuid().safeParse(id).success) return null
  const { data, error } = await supabase
    .from("properties")
    .select(`*, images:property_images(${IMAGE_FIELDS})`)
    .eq("id", id)
    .order("sort_order", { referencedTable: "property_images", ascending: true })
    .maybeSingle()
  if (error) throw new Error(`Could not load the property: ${error.message}`)
  if (!data) return null
  const { search_text: _s, ...rest } = data
  void _s
  return rest
}

/**
 * Company details of each website that has any. Read fresh, not through the cached getSiteSettings(): the other
 * website's admin may have just changed them, and a form filled with older values would undo that on save.
 */
export async function getAllSiteSettings(): Promise<Partial<Record<SiteKey, SiteSettings>>> {
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from("site_settings").select("*")
  if (error) throw new Error(`Could not load the settings: ${error.message}`)
  return Object.fromEntries(data.map((row) => [row.id, toSiteSettings(row)]))
}

export type AdminEnquiry = EnquiryRow & { property: Pick<PropertyRow, "id" | "title" | "slug"> | null }

export const ENQUIRY_VIEWS = ["new", "handled", "all"] as const

const enquiryParams = z.object({
  show: z.enum(ENQUIRY_VIEWS).catch("new"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

export function parseEnquiryParams(sp: Record<string, string | string[] | undefined>) {
  return enquiryParams.parse({ show: first(sp.show), page: first(sp.page) })
}

export async function getEnquiries({ show, page }: z.output<typeof enquiryParams>) {
  const { supabase } = await requireAdmin()
  let query = supabase
    .from("enquiries")
    .select("*, property:properties(id, title, slug)", { count: "exact" })
  if (show !== "all") query = query.eq("status", show)

  const from = (page - 1) * ADMIN_PAGE_SIZE
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, from + ADMIN_PAGE_SIZE - 1)
  if (error?.code === "PGRST103") return { items: [], total: count ?? 0 }
  if (error) throw new Error(`Could not load enquiries: ${error.message}`)
  return { items: data as AdminEnquiry[], total: count ?? 0 }
}

export async function getDashboard() {
  const { supabase, user } = await requireAdmin()
  const head = { count: "exact", head: true } as const
  const props = () => supabase.from("properties").select("id", head)

  const [total, published, sold, rented, newEnquiries, recent, enquiries] = await Promise.all([
    props(),
    props().eq("is_published", true),
    props().eq("status", "sold"),
    props().eq("status", "rented"),
    supabase.from("enquiries").select("id", head).eq("status", "new"),
    supabase
      .from("properties")
      .select(ADMIN_ROW_FIELDS)
      .order("updated_at", { ascending: false })
      .order("sort_order", { referencedTable: "property_images", ascending: true })
      .limit(1, { referencedTable: "property_images" })
      .limit(5),
    supabase
      .from("enquiries")
      .select("*, property:properties(id, title, slug)")
      .order("created_at", { ascending: false })
      .limit(5),
  ])

  const firstError = [total, published, sold, rented, newEnquiries, recent, enquiries].find((r) => r.error)?.error
  if (firstError) throw new Error(`Could not load the dashboard: ${firstError.message}`)

  const t = total.count ?? 0
  const p = published.count ?? 0
  return {
    email: user.email ?? null,
    counts: {
      total: t,
      published: p,
      drafts: t - p,
      sold: sold.count ?? 0,
      rented: rented.count ?? 0,
      newEnquiries: newEnquiries.count ?? 0,
    },
    recentProperties: (recent.data as unknown as RawAdminRow[]).map(toAdminRow),
    recentEnquiries: enquiries.data as AdminEnquiry[],
  }
}
