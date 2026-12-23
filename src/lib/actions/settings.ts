"use server"

import { updateTag } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { IMAGE_BUCKET } from "@/lib/constants"
import { CONTENT_PHOTOS, type ContentPhoto } from "@/lib/validations/content"
import { settingsFormSchema, siteImageSchema, siteKeySchema, type SiteImageField } from "@/lib/validations/settings"
import type { Json } from "@/types/database"
import { type ActionResult, zodFieldErrors } from "./result"

/** Saves one website's company details. The first save for a new website creates its row. */
export async function saveSettings(siteInput: unknown, input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const site = siteKeySchema.safeParse(siteInput)
  if (!site.success) return { ok: false, error: "Unknown website" }
  const parsed = settingsFormSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }

  // Keep what this form doesn't hold (the photos, and anything a newer version added) instead of overwriting it.
  // ponytail: read then write; use a jsonb merge in SQL if several people ever edit settings at the same moment.
  const { data: saved, error: readError } = await supabase.from("site_settings").select("page_content").eq("id", site.data).maybeSingle()
  if (readError) return { ok: false, error: `Could not save settings: ${readError.message}` }
  const page_content = { ...asObject(saved?.page_content), ...parsed.data.page_content }

  const { error } = await supabase.from("site_settings").upsert({ id: site.data, ...parsed.data, page_content })
  if (error) return { ok: false, error: `Could not save settings: ${error.message}` }
  updateTag("settings")
  return { ok: true }
}

const isContentPhoto = (field: SiteImageField): field is ContentPhoto => (CONTENT_PHOTOS as readonly string[]).includes(field)
const asObject = (v: Json | undefined) => (v && typeof v === "object" && !Array.isArray(v) ? v : {})

/**
 * Sets (or clears, with path: null) the logo or another site photo right after its upload, and deletes the
 * file it replaces. Saving immediately means an abandoned settings form never leaves orphaned files.
 */
export async function setSiteImage(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = siteImageSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid image" }
  const { site, field, path } = parsed.data

  const { data: before, error: readError } = await supabase
    .from("site_settings")
    .select("logo_path, hero_image_path, about_image_path, page_content")
    .eq("id", site)
    .maybeSingle()
  if (readError) {
    // Without the current content, saving a photo would wipe the texts stored beside it.
    if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path])
    return { ok: false, error: `Could not save the image: ${readError.message}` }
  }

  const content = asObject(before?.page_content)
  const photos = asObject(content.photos)
  const patch = isContentPhoto(field) ? { page_content: { ...content, photos: { ...photos, [field]: path } } } : { [field]: path }
  const { data, error } = await supabase.from("site_settings").update(patch).eq("id", site).select("id").maybeSingle()
  if (error || !data) {
    if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path])
    return { ok: false, error: error ? `Could not save the image: ${error.message}` : "Save the company name first, then add photos." }
  }
  updateTag("settings")

  const old = isContentPhoto(field) ? photos[field] : before?.[field]
  if (typeof old === "string" && old !== path) {
    const { error: storageError } = await supabase.storage.from(IMAGE_BUCKET).remove([old])
    if (storageError) {
      console.error("[storage] site image cleanup failed", old, storageError.message)
      return { ok: true, warning: "Image saved, but the old file could not be removed from storage." }
    }
  }
  return { ok: true }
}
