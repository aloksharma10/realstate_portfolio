import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthShell } from "@/components/admin/auth-shell"
import { LoginForm } from "@/components/admin/auth-forms"

export const metadata: Metadata = { title: "Sign in" }

const NOTICES: Record<string, string> = {
  not_authorised: "This account is not authorised to manage the website.",
  link_expired: "That link has expired or was already used. Use “Forgot password?” to get a new one.",
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <AuthShell title="Welcome back" description="Sign in to manage your listings and enquiries.">
      {/* The ?error notice is request data, so only the form waits for it; the page shell stays static. */}
      <Suspense fallback={<LoginForm />}>
        <LoginWithNotice searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  )
}

async function LoginWithNotice({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { error } = await searchParams
  return <LoginForm notice={typeof error === "string" ? NOTICES[error] : undefined} />
}
