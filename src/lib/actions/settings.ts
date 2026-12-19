"use server"

import { updateTag } from "next/cache"
import { requireAdmin } from "@/lib/auth"
import { IMAGE_BUCKET } from "@/lib/constants"
import { settingsFormSchema, siteImageSchema } from "@/lib/validations/settings"
import { type ActionResult, zodFieldErrors } from "./result"

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = settingsFormSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }

  const { data, error } = await supabase.from("site_settings").update(parsed.data).eq("id", true).select("id").maybeSingle()
  if (error) return { ok: false, error: `Could not save settings: ${error.message}` }
  if (!data) return { ok: false, error: "The settings row is missing — run the database migrations." }
  updateTag("settings")
  return { ok: true }
}

/**
 * Sets (or clears, with path: null) the logo, hero or about image right after its upload, and deletes the
 * file it replaces. Saving immediately means an abandoned settings form never leaves orphaned files.
 */
export async function setSiteImage(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = siteImageSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid image" }
  const { field, path } = parsed.data

  const { data: before } = await supabase
    .from("site_settings")
    .select("logo_path, hero_image_path, about_image_path")
    .maybeSingle()

  const patch =
    field === "logo_path"
      ? { logo_path: path }
      : field === "hero_image_path"
        ? { hero_image_path: path }
        : { about_image_path: path }
  const { data, error } = await supabase.from("site_settings").update(patch).eq("id", true).select("id").maybeSingle()
  if (error || !data) {
    if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path])
    return { ok: false, error: `Could not save the image: ${error?.message ?? "settings row missing"}` }
  }
  updateTag("settings")

  const old = before?.[field]
  if (old && old !== path) {
    const { error: storageError } = await supabase.storage.from(IMAGE_BUCKET).remove([old])
    if (storageError) {
      console.error("[storage] site image cleanup failed", old, storageError.message)
      return { ok: true, warning: "Image saved, but the old file could not be removed from storage." }
    }
  }
  return { ok: true }
}
