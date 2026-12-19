import type { Metadata } from "next"
import { AuthShell } from "@/components/admin/auth-shell"
import { ResetPasswordForm } from "@/components/admin/auth-forms"

export const metadata: Metadata = { title: "Choose a new password" }

/** Reached from the reset email via /auth/callback, which has already signed the user in. */
export default function ResetPasswordPage() {
  return (
    <AuthShell title="New password" description="Choose a new password for your admin account.">
      <ResetPasswordForm />
    </AuthShell>
  )
}
