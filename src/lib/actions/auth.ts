"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import { SITE_URL } from "@/lib/seo"

export type AuthState = { error?: string; message?: string; email?: string }

const signInSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(200),
})

/**
 * Email + password sign-in. A valid Supabase account is NOT enough: the user must also be in
 * public.admin_users, otherwise they are signed straight back out.
 */
export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim()
  const parsed = signInSchema.safeParse({ email, password: formData.get("password") })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, email }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    return {
      error: error.code === "invalid_credentials" ? "Incorrect email or password." : error.message,
      email,
    }
  }

  const { data: admin } = await supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle()
  if (!admin) {
    await supabase.auth.signOut()
    return { error: "This account is not authorised to manage the website.", email }
  }
  redirect("/admin")
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/admin/login")
}

/** Always answers the same way, so the form cannot be used to discover which emails have accounts. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim()
  const parsed = z.email().safeParse(email)
  if (!parsed.success) return { error: "Enter a valid email address", email }

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${SITE_URL}/auth/callback?next=/admin/reset-password`,
  })
  if (error) console.error("[auth] reset email failed", error.code, error.message)
  return {
    message: "If that email belongs to an admin account, a reset link is on its way. Check your inbox and spam folder.",
    email,
  }
}

const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "The two passwords do not match", path: ["confirm"] })

/** Second half of "Forgot password": /auth/callback has signed the user in from the email link. */
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = newPasswordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "This reset link has expired. Request a new one from the sign-in page." }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { error: error.message }
  redirect("/admin")
}
