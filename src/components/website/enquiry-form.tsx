"use client"

import { useActionState, useId, useState } from "react"
import { cn } from "cn"
import { CheckCircle2, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { submitEnquiry } from "@/lib/actions/enquiries"
import { enquirySchema, type EnquiryState } from "@/lib/validations/enquiry"
import { enquiryFormMessage, withMessage } from "@/lib/whatsapp"

type Props = {
  propertyId?: string
  defaultMessage?: string
  whatsappHref?: string | null
  compact?: boolean
  className?: string
}

/**
 * Works without JavaScript (plain form POST to a server action); with JS it submits in place and, when the
 * website has a WhatsApp number, also opens WhatsApp with what the visitor typed.
 */
export function EnquiryForm({ propertyId, defaultMessage, whatsappHref, compact, className }: Props) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, { status: "idle" })
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`
  const [sentHref, setSentHref] = useState<string | null>(null)

  // Runs in the click itself, so browsers never block the new tab. The save carries on here at the same time.
  // Invalid details open nothing: the server answers with the field errors instead.
  function openWhatsapp(e: React.FormEvent<HTMLFormElement>) {
    if (!whatsappHref) return
    const parsed = enquirySchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)))
    if (!parsed.success) return
    // The address the visitor is actually on, so the link is right on every domain.
    const href = withMessage(whatsappHref, enquiryFormMessage(parsed.data, propertyId ? location.origin + location.pathname : undefined))
    setSentHref(href)
    window.open(href, "_blank", "noopener,noreferrer")
  }

  if (state.status === "success") {
    return (
      <div role="status" className={cn("flex flex-col items-center gap-3 py-8 text-center", className)}>
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <p className="font-display text-2xl text-primary">Thank you — we&apos;ll be in touch shortly.</p>
        <p className="text-sm text-muted-foreground">We usually reply within a few working hours.</p>
        {whatsappHref ? (
          <a href={sentHref ?? whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-gold-ink hover:underline">
            <WhatsAppIcon className="size-4" />
            {sentHref ? "WhatsApp did not open? Send your message there" : "Prefer WhatsApp? Message us now"}
          </a>
        ) : null}
      </div>
    )
  }

  const err = state.status === "error" ? state : null
  const v = err?.values ?? {}
  const fieldError = (name: keyof NonNullable<typeof v>) => err?.fieldErrors?.[name]
  const a11y = (name: keyof NonNullable<typeof v>) =>
    fieldError(name) ? { "aria-invalid": true, "aria-describedby": `${id(name)}-error` } : {}

  return (
    <form action={action} onSubmit={openWhatsapp} className={cn("grid gap-4", className)} noValidate>
      {propertyId ? <input type="hidden" name="property_id" value={propertyId} /> : null}
      {/* Honeypot — hidden from people and assistive tech, tempting to bots. Its name and label mean nothing to
          browser autofill or password managers on purpose: a box they fill in would silently drop a real enquiry. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="leave_empty" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" />
        </label>
      </div>

      <div className={cn("grid gap-4", !compact && "sm:grid-cols-2")}>
        <Field label="Your name" id={id("name")} error={fieldError("name")}>
          <Input id={id("name")} name="name" autoComplete="name" required defaultValue={v.name} {...a11y("name")} className="h-11" />
        </Field>
        <Field label="Phone number" id={id("phone")} error={fieldError("phone")}>
          <Input id={id("phone")} name="phone" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={v.phone} {...a11y("phone")} className="h-11" />
        </Field>
      </div>
      <Field label="Email (optional)" id={id("email")} error={fieldError("email")}>
        <Input id={id("email")} name="email" type="email" autoComplete="email" defaultValue={v.email} {...a11y("email")} className="h-11" />
      </Field>
      <Field label="Message" id={id("message")} error={fieldError("message")}>
        <Textarea id={id("message")} name="message" rows={compact ? 3 : 5} defaultValue={v.message ?? defaultMessage} maxLength={2000} {...a11y("message")} />
      </Field>

      {err ? (
        <p role="alert" className="text-sm text-destructive">
          {err.message}
        </p>
      ) : null}

      <Button type="submit" size="lg" isLoading={pending} icon={Send} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Send enquiry"}
      </Button>
      <p className="text-xs text-muted-foreground">
        {whatsappHref ? "Your message also opens in WhatsApp, ready to send. " : null}
        We only use your details to reply to this enquiry.
      </p>
    </form>
  )
}

function Field({ label, id, error, children }: { label: string; id: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
