"use client"

import { useActionState, useId, useState } from "react"
import { ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { requestPasswordReset, signIn, updatePassword, type AuthState } from "@/lib/actions/auth"

function FormError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
      {message}
    </p>
  )
}

function PasswordInput({ id, ...props }: React.ComponentProps<"input"> & { id: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input id={id} type={visible ? "text" : "password"} className="pr-11" {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function LoginForm({ notice }: { notice?: string }) {
  const [mode, setMode] = useState<"signin" | "reset">("signin")
  const [signInState, signInAction, signingIn] = useActionState(signIn, {} as AuthState)
  const [resetState, resetAction, sendingReset] = useActionState(requestPasswordReset, {} as AuthState)
  const id = useId()
  const errorId = `${id}-error`

  if (mode === "reset") {
    return (
      <div className="space-y-5">
        {resetState.message ? (
          <div role="status" className="flex gap-3 rounded-md border border-success/25 bg-success/5 px-4 py-3 text-sm text-foreground">
            <MailCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            {resetState.message}
          </div>
        ) : (
          <form action={resetAction} className="space-y-5" noValidate>
            <p className="text-sm text-muted-foreground">Enter your admin email and we will send you a link to choose a new password.</p>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-reset-email`}>Email</Label>
              <Input
                id={`${id}-reset-email`}
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={resetState.email ?? signInState.email}
                aria-invalid={!!resetState.error || undefined}
                aria-describedby={resetState.error ? errorId : undefined}
              />
            </div>
            <FormError id={errorId} message={resetState.error} />
            <Button type="submit" size="lg" className="w-full" isLoading={sendingReset}>
              Send reset link
            </Button>
          </form>
        )}
        <Button type="button" variant="link" className="px-0" icon={ArrowLeft} onClick={() => setMode("signin")}>
          Back to sign in
        </Button>
      </div>
    )
  }

  const error = signInState.error ?? notice
  return (
    <form action={signInAction} className="space-y-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-email`}>Email</Label>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={signInState.email}
          aria-invalid={!!signInState.error || undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor={`${id}-password`}>Password</Label>
          <button
            type="button"
            onClick={() => setMode("reset")}
            className="rounded-sm text-xs font-medium text-gold-ink underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            Forgot password?
          </button>
        </div>
        <PasswordInput
          id={`${id}-password`}
          name="password"
          autoComplete="current-password"
          required
          aria-invalid={!!signInState.error || undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      <FormError id={errorId} message={error} />
      <Button type="submit" size="lg" className="w-full" isLoading={signingIn}>
        Sign in
      </Button>
    </form>
  )
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, {} as AuthState)
  const id = useId()
  const errorId = `${id}-error`
  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-password`}>New password</Label>
        <PasswordInput
          id={`${id}-password`}
          name="password"
          autoComplete="new-password"
          minLength={8}
          required
          autoFocus
          aria-describedby={`${id}-hint${state.error ? ` ${errorId}` : ""}`}
        />
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          At least 8 characters. A short sentence is easy to remember and hard to guess.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-confirm`}>Confirm new password</Label>
        <PasswordInput id={`${id}-confirm`} name="confirm" autoComplete="new-password" required />
      </div>
      <FormError id={errorId} message={state.error} />
      <Button type="submit" size="lg" className="w-full" isLoading={pending}>
        Save password
      </Button>
    </form>
  )
}
