"use server"

import { updateTag } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { DEMO_SLUG_PREFIX, IMAGE_BUCKET } from "@/lib/constants"
import { propertySchema } from "@/lib/validations/property"
import { siteKeySchema } from "@/lib/validations/settings"
import { z } from "zod"
import { type ActionResult, zodFieldErrors } from "./result"

const idSchema = z.uuid()

/** Refresh every cached public page that shows this property. */
function refreshPublic(...slugs: (string | null | undefined)[]) {
  updateTag("properties")
  for (const slug of slugs) if (slug) updateTag(`property:${slug}`)
}

async function imageCount(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], propertyId: string) {
  const { count } = await supabase
    .from("property_images")
    .select("id", { count: "exact", head: true })
    .eq("property_id", propertyId)
  return count ?? 0
}

function slugTaken(slug: string): ActionResult<{ id: string }> {
  return {
    ok: false,
    error: "Another property already uses this web address.",
    fieldErrors: { slug: `"${slug}" is already used — try "${slug}-2" or add the locality.` },
  }
}

/** Step 1 of creating a listing: save the details as a draft, then the owner adds photos. */
export async function createProperty(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin()
  const parsed = propertySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }

  // Always starts as a draft — a listing cannot go live until it has at least one photo.
  const { data, error } = await supabase
    .from("properties")
    .insert({ ...parsed.data, is_published: false })
    .select("id")
    .single()

  if (error?.code === "23505") return slugTaken(parsed.data.slug)
  if (error) return { ok: false, error: `Could not save the property: ${error.message}` }
  refreshPublic()
  return { ok: true, data: { id: data.id } }
}

export async function updateProperty(id: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin()
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid property" }
  const parsed = propertySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }

  if (parsed.data.is_published && (await imageCount(supabase, id)) === 0) {
    return {
      ok: false,
      error: "Add at least one photo before publishing.",
      fieldErrors: { is_published: "Add at least one photo before publishing." },
    }
  }

  const { data: before } = await supabase.from("properties").select("slug").eq("id", id).maybeSingle()
  if (!before) return { ok: false, error: "This property no longer exists." }

  const { error } = await supabase.from("properties").update(parsed.data).eq("id", id)
  if (error?.code === "23505") return slugTaken(parsed.data.slug)
  if (error) return { ok: false, error: `Could not save the property: ${error.message}` }

  refreshPublic(before.slug, parsed.data.slug)
  return { ok: true, data: { id } }
}

export async function setPublished(id: string, published: boolean): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid property" }
  if (published && (await imageCount(supabase, id)) === 0) {
    return { ok: false, error: "Add at least one photo before publishing." }
  }
  const { data, error } = await supabase
    .from("properties")
    .update({ is_published: published })
    .eq("id", id)
    .select("slug")
    .maybeSingle()
  if (error) return { ok: false, error: error.message }
  if (!data) return { ok: false, error: "This property no longer exists." }
  refreshPublic(data.slug)
  return { ok: true }
}

const siteOrderSchema = z.object({ site: siteKeySchema, ids: z.array(z.uuid()).max(2000) })

/** Saves the order one website shows its listings in (the first id comes first). */
export async function saveSiteOrder(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = siteOrderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid order" }
  const { error } = await supabase.rpc("set_site_order", { p_site: parsed.data.site, p_property_ids: parsed.data.ids })
  if (error) return { ok: false, error: `Could not save the order: ${error.message}` }
  refreshPublic()
  return { ok: true }
}

/** Deletes the listing (images rows cascade) and then its files in Storage. */
export async function deleteProperty(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  if (!idSchema.safeParse(id).success) return { ok: false, error: "Invalid property" }

  const { data: property } = await supabase
    .from("properties")
    .select("slug, property_images(storage_path)")
    .eq("id", id)
    .maybeSingle()
  if (!property) return { ok: false, error: "This property no longer exists." }

  const { error } = await supabase.from("properties").delete().eq("id", id)
  if (error) return { ok: false, error: `Could not delete: ${error.message}` }
  refreshPublic(property.slug)

  // Files are removed only after the row is gone, so the site never shows broken images.
  const paths = property.property_images.map((i) => i.storage_path)
  return removeFiles(supabase, paths)
}

/** Handover helper: removes every demo listing created by scripts/seed-demo.ts. */
export async function deleteDemoProperties(): Promise<ActionResult<{ count: number }>> {
  const { supabase } = await requireAdmin()
  const { data: demos, error: listError } = await supabase
    .from("properties")
    .select("id, property_images(storage_path)")
    .like("slug", `${DEMO_SLUG_PREFIX}%`)
  if (listError) return { ok: false, error: listError.message }
  if (!demos.length) return { ok: true, data: { count: 0 } }

  const { error } = await supabase
    .from("properties")
    .delete()
    .in(
      "id",
      demos.map((d) => d.id)
    )
  if (error) return { ok: false, error: error.message }
  refreshPublic()

  const cleanup = await removeFiles(
    supabase,
    demos.flatMap((d) => d.property_images.map((i) => i.storage_path))
  )
  return { ok: true, data: { count: demos.length }, warning: cleanup.ok ? cleanup.warning : cleanup.error }
}

async function removeFiles(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  paths: string[]
): Promise<ActionResult> {
  if (!paths.length) return { ok: true }
  const { error } = await supabase.storage.from(IMAGE_BUCKET).remove(paths)
  if (error) {
    // ponytail: the listing is already gone; leftover files are invisible and harmless but take space.
    // Add a scheduled orphan sweep if this ever shows up in the logs.
    console.error("[storage] cleanup failed", paths, error.message)
    return { ok: true, warning: "The listing was deleted, but some photo files could not be removed from storage." }
  }
  return { ok: true }
}
