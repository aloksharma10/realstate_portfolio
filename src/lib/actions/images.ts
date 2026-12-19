"use server"

import { randomUUID } from "node:crypto"
import { updateTag } from "next/cache"
import { z } from "zod"
import { requireAdmin } from "@/lib/auth"
import { IMAGE_BUCKET, MAX_IMAGE_BYTES } from "@/lib/constants"
import { browserUploadUrl } from "@/lib/supabase/env"
import { altTextSchema, attachImageSchema, imageMetaSchema, reorderSchema } from "@/lib/validations/property"
import type { PropertyImage } from "@/types"
import type { ActionResult } from "./result"

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const

async function refreshFor(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], propertyId: string) {
  updateTag("properties")
  const { data } = await supabase.from("properties").select("slug").eq("id", propertyId).maybeSingle()
  if (data) updateTag(`property:${data.slug}`)
}

/**
 * Step 1 of an upload: the server picks a unique path inside the property's folder and returns a
 * one-time signed upload URL. The browser then uploads straight to Storage (Server Actions cap request
 * bodies at 1 MB, and this keeps photos off our server). Size/type are enforced again by the bucket.
 */
export async function createUploadUrl(
  input: unknown
): Promise<ActionResult<{ path: string; signedUrl: string }>> {
  const { supabase } = await requireAdmin()
  const parsed = imageMetaSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid image" }

  const { propertyId, contentType } = parsed.data
  const { data: property } = await supabase.from("properties").select("id").eq("id", propertyId).maybeSingle()
  if (!property) return { ok: false, error: "Save the property before adding photos." }

  const path = `properties/${propertyId}/${randomUUID()}.${EXT[contentType]}`
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path)
  if (error) return { ok: false, error: `Could not start the upload: ${error.message}` }
  return { ok: true, data: { path, signedUrl: browserUploadUrl(data.signedUrl) } }
}

/** Step 2: record the uploaded file. If the database insert fails, the file is deleted (no orphans). */
export async function attachImage(input: unknown): Promise<ActionResult<PropertyImage>> {
  const { supabase } = await requireAdmin()
  const parsed = attachImageSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid image details" }
  const { propertyId, path, altText, width, height, blurDataUrl } = parsed.data

  // The path must belong to this property's folder — never trust the client with someone else's file.
  if (!path.startsWith(`properties/${propertyId}/`)) return { ok: false, error: "Invalid image path" }

  const { data: last } = await supabase
    .from("property_images")
    .select("sort_order")
    .eq("property_id", propertyId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from("property_images")
    .insert({
      property_id: propertyId,
      storage_path: path,
      alt_text: altText || null,
      width: width ?? null,
      height: height ?? null,
      blur_data_url: blurDataUrl ?? null,
      sort_order: (last?.sort_order ?? -1) + 1,
    })
    .select("id, storage_path, alt_text, blur_data_url, width, height, sort_order")
    .single()

  if (error) {
    await supabase.storage.from(IMAGE_BUCKET).remove([path])
    return { ok: false, error: `Could not save the photo: ${error.message}` }
  }
  await refreshFor(supabase, propertyId)
  return { ok: true, data }
}

export async function deleteImage(imageId: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  if (!z.uuid().safeParse(imageId).success) return { ok: false, error: "Invalid photo" }

  const { data: image } = await supabase
    .from("property_images")
    .select("id, storage_path, property_id, properties(is_published)")
    .eq("id", imageId)
    .maybeSingle()
  if (!image) return { ok: false, error: "This photo no longer exists." }

  if (image.properties?.is_published) {
    const { count } = await supabase
      .from("property_images")
      .select("id", { count: "exact", head: true })
      .eq("property_id", image.property_id)
    if ((count ?? 0) <= 1) {
      return { ok: false, error: "A published listing needs at least one photo. Add another photo or unpublish first." }
    }
  }

  const { error } = await supabase.from("property_images").delete().eq("id", imageId)
  if (error) return { ok: false, error: error.message }
  await refreshFor(supabase, image.property_id)

  const { error: storageError } = await supabase.storage.from(IMAGE_BUCKET).remove([image.storage_path])
  if (storageError) {
    console.error("[storage] photo cleanup failed", image.storage_path, storageError.message)
    return { ok: true, warning: "Photo removed, but its file could not be deleted from storage." }
  }
  return { ok: true }
}

/** Saves a new order (the first photo is the cover) in one atomic database call. */
export async function reorderImages(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = reorderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid order" }
  const { error } = await supabase.rpc("reorder_property_images", {
    p_property_id: parsed.data.propertyId,
    p_image_ids: parsed.data.imageIds,
  })
  if (error) return { ok: false, error: error.message }
  await refreshFor(supabase, parsed.data.propertyId)
  return { ok: true }
}

export async function updateAltText(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = altTextSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Keep the description under 200 characters." }
  const { data, error } = await supabase
    .from("property_images")
    .update({ alt_text: parsed.data.altText || null })
    .eq("id", parsed.data.imageId)
    .select("property_id")
    .maybeSingle()
  if (error) return { ok: false, error: error.message }
  if (data) await refreshFor(supabase, data.property_id)
  return { ok: true }
}

const siteAssetSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive().max(MAX_IMAGE_BYTES, "Images must be under 5 MB"),
})

/** Signed upload URL for a logo / hero / about image (stored under site/). */
export async function createSiteUploadUrl(input: unknown): Promise<ActionResult<{ path: string; signedUrl: string }>> {
  const { supabase } = await requireAdmin()
  const parsed = siteAssetSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid image" }
  const path = `site/${randomUUID()}.${EXT[parsed.data.contentType]}`
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUploadUrl(path)
  if (error) return { ok: false, error: `Could not start the upload: ${error.message}` }
  return { ok: true, data: { path, signedUrl: browserUploadUrl(data.signedUrl) } }
}
