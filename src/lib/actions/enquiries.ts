"use server"

import { refresh } from "next/cache"
import { z } from "zod"
import { requireAdmin } from "@/lib/auth"
import { SITE } from "@/lib/site"
import { createPublicClient } from "@/lib/supabase/public"
import { enquirySchema, type EnquiryState } from "@/lib/validations/enquiry"
import type { ActionResult } from "./result"

/**
 * Public contact / property enquiry. Validated server-side with Zod and inserted with the anon role —
 * RLS lets anon INSERT (only for published properties) but never read enquiries back.
 */
export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  // Honeypot: real visitors never see or fill this field. Bots get a fake success and nothing is stored.
  if (String(formData.get("leave_empty") ?? "").trim()) return { status: "success" }

  const raw = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    property_id: String(formData.get("property_id") ?? ""),
  }
  const parsed = enquirySchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof typeof raw, string>> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof typeof raw
      fieldErrors[key] ??= issue.message
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values: raw }
  }

  const { error } = await createPublicClient()
    .from("enquiries")
    .insert({ ...parsed.data, site: SITE, source: parsed.data.property_id ? "property" : "contact" })

  if (error) {
    console.error("[enquiry] insert failed", error.code, error.message)
    return {
      status: "error",
      message: "Sorry, we could not send your message just now. Please try again or reach us on WhatsApp.",
      values: raw,
    }
  }
  return { status: "success" }
}

const enquiryStatusSchema = z.object({ id: z.uuid(), status: z.enum(["new", "handled"]) })

export async function setEnquiryStatus(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const parsed = enquiryStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid enquiry" }
  const { error } = await supabase.from("enquiries").update({ status: parsed.data.status }).eq("id", parsed.data.id)
  if (error) return { ok: false, error: error.message }
  refresh()
  return { ok: true }
}

export async function deleteEnquiry(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid enquiry" }
  const { error } = await supabase.from("enquiries").delete().eq("id", id)
  if (error) return { ok: false, error: error.message }
  refresh()
  return { ok: true }
}
