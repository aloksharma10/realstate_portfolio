"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { ImageManager } from "@/components/admin/image-manager"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { setPublished } from "@/lib/actions/properties"

/**
 * Step 2 of adding a listing, right after its details are saved: photos and Publish in one window, so the owner never
 * has to find the listing again. It stays open until the next page loads, so the form behind it cannot be sent twice.
 */
export function PhotosStep({ id, title }: { id: string; title: string }) {
  const router = useRouter()
  const [state, setState] = useState({ photos: 0, busy: false })
  const [publishing, startPublishing] = useTransition()
  const [done, setDone] = useState(false)
  const locked = state.busy || publishing || done

  const leave = (message: string) => {
    setDone(true)
    toast.success(message)
    router.push("/admin/properties")
  }

  const publish = () =>
    startPublishing(async () => {
      const res = await setPublished(id, true)
      if (!res.ok) return void toast.error(res.error)
      leave("Published — it is now live on the website.")
    })

  const keepDraft = () =>
    leave(state.photos ? "Saved as a draft. Publish it from the list whenever you are ready." : "Saved as a draft. Add photos any time from Edit.")

  const hint = state.busy
    ? "Wait for the photos to finish uploading."
    : state.photos
      ? `${state.photos} ${state.photos === 1 ? "photo" : "photos"} added. The first one is the cover.`
      : "Add at least one photo to publish."

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !locked && keepDraft()}
      title="Add photos"
      description={`“${title}” is saved as a draft. Add its photos, then publish it.`}
      className="sm:max-w-2xl"
    >
      {/* data-vaul-no-drag: on phones, dragging a photo must not pull the drawer closed. */}
      <div className="px-6 pt-4 pb-6" data-vaul-no-drag>
        <ImageManager propertyId={id} propertyTitle={title} initialImages={[]} onChange={setState} />
      </div>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t bg-background px-6 py-4">
        <p className="mr-auto basis-full text-xs text-muted-foreground sm:basis-auto" aria-live="polite">
          {hint}
        </p>
        <Button variant="outline" disabled={locked} onClick={keepDraft}>
          Save as draft
        </Button>
        <Button disabled={!state.photos || locked} isLoading={publishing} onClick={publish}>
          Publish now
        </Button>
      </div>
    </Modal>
  )
}
