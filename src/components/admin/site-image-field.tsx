"use client"

import Image from "next/image"
import { useId, useState } from "react"
import { cn } from "cn"
import { ImagePlus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { createSiteUploadUrl } from "@/lib/actions/images"
import { setSiteImage } from "@/lib/actions/settings"
import { prepareImage, uploadWithProgress } from "@/lib/image-compress"
import type { SiteKey } from "@/lib/site"
import { storageUrl } from "@/lib/supabase/env"
import type { SiteImageField as Field } from "@/lib/validations/settings"

/** Logo / hero / about image. Saved immediately on upload (not with the text form), replacing the old file. */
export function SiteImageField({
  site,
  field,
  label,
  hint,
  path,
  fallbackNote,
  className,
  fit = "cover",
}: {
  site: SiteKey
  field: Field
  label: string
  hint: string
  path: string | null
  fallbackNote?: string
  className?: string
  fit?: "cover" | "contain"
}) {
  const [busy, setBusy] = useState<"uploading" | "removing" | null>(null)
  const [progress, setProgress] = useState(0)
  const id = useId()
  const src = storageUrl(path)

  async function upload(file: File) {
    setBusy("uploading")
    setProgress(0)
    try {
      const prepared = await prepareImage(file, { png: field === "favicon" }).catch(() => {
        throw new Error("This file could not be read. Save it as JPEG or PNG and try again.")
      })
      const ticket = await createSiteUploadUrl({ contentType: prepared.contentType, size: prepared.blob.size })
      if (!ticket.ok) throw new Error(ticket.error)
      await uploadWithProgress(ticket.data.signedUrl, prepared.blob, setProgress)
      const res = await setSiteImage({ site, field, path: ticket.data.path })
      if (!res.ok) throw new Error(res.error)
      toast.success(`${label} updated.`)
      if (res.warning) toast.warning(res.warning)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed")
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    setBusy("removing")
    const res = await setSiteImage({ site, field, path: null })
    setBusy(null)
    if (!res.ok) toast.error(res.error)
    else toast.success(`${label} removed.`)
  }

  return (
    <div className="grid gap-2">
      <span id={`${id}-label`} className="text-sm font-medium">
        {label}
      </span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className={cn("relative w-full shrink-0 overflow-hidden rounded-lg border bg-muted sm:w-56", className)}>
          {src ? (
            <Image src={src} alt="" fill sizes="224px" className={fit === "contain" ? "object-contain p-3" : "object-cover"} />
          ) : (
            <span className="absolute inset-0 grid place-items-center px-3 text-center text-xs text-muted-foreground">
              {fallbackNote ?? "No image"}
            </span>
          )}
        </div>
        <div className="grid gap-3">
          <p className="text-xs text-muted-foreground">{hint}</p>
          {busy === "uploading" ? (
            <Progress value={progress} className="h-1 w-48" aria-labelledby={`${id}-label`} />
          ) : null}
          <div className="flex flex-wrap gap-2">
            <label
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-2.5 text-[0.8rem] font-medium transition-colors hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                busy && "pointer-events-none opacity-50"
              )}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy !== null}
                aria-describedby={`${id}-label`}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  if (file) void upload(file)
                }}
              />
              <ImagePlus className="size-3.5" aria-hidden />
              {src ? "Replace" : "Upload"}
            </label>
            {src ? (
              <Button type="button" size="sm" variant="ghost" icon={Trash2} isLoading={busy === "removing"} disabled={busy !== null} onClick={remove}>
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
