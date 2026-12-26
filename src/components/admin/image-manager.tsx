"use client"

import Image from "next/image"
import { useEffect, useId, useRef, useState, useTransition } from "react"
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"
import { GripVertical, ImagePlus, RotateCcw, Star, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { attachImage, createUploadUrl, deleteImage, reorderImages, updateAltText } from "@/lib/actions/images"
import { MAX_IMAGE_BYTES } from "@/lib/constants"
import { prepareImage, uploadWithProgress } from "@/lib/image-compress"
import { storageUrl } from "@/lib/supabase/env"
import type { PropertyImage } from "@/types"

/** Originals can be big phone photos — they are shrunk in the browser before upload. */
const MAX_ORIGINAL_BYTES = 30 * 1024 * 1024

type Upload = {
  key: string
  file: File
  stage: "queued" | "processing" | "uploading" | "saving" | "error"
  progress: number
  error?: string
}

const STAGE_LABEL: Record<Upload["stage"], string> = {
  queued: "Waiting…",
  processing: "Optimising…",
  uploading: "Uploading…",
  saving: "Saving…",
  error: "Failed",
}

export function ImageManager({
  propertyId,
  propertyTitle,
  initialImages,
  onChange,
}: {
  propertyId: string
  propertyTitle: string
  initialImages: PropertyImage[]
  /** Told how many photos are saved and whether an upload is still running (e.g. to enable a Publish button). */
  onChange?: (state: { photos: number; busy: boolean }) => void
}) {
  // Local state is the source of truth after mount; server re-renders after each action are ignored here.
  const [images, setImages] = useState(initialImages)
  const [uploads, setUploads] = useState<Upload[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [toDelete, setToDelete] = useState<PropertyImage | null>(null)
  const [deleting, startDelete] = useTransition()
  const [, startReorder] = useTransition()
  const queue = useRef<Upload[]>([])
  const running = useRef(false)
  const photoNumber = useRef(initialImages.length)
  // A server-stable id: without it dnd-kit numbers its screen-reader hints differently on the server and in the browser.
  const dndId = useId()

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Long-press on touch so the page can still scroll.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const busy = uploads.some((u) => u.stage !== "error")
  useEffect(() => onChange?.({ photos: images.length, busy }), [onChange, images.length, busy])

  const patch = (key: string, p: Partial<Upload>) =>
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)))

  async function processOne(u: Upload) {
    try {
      patch(u.key, { stage: "processing", progress: 0, error: undefined })
      const prepared = await prepareImage(u.file).catch(() => {
        throw new Error("This file could not be read. Save it as JPEG or PNG and try again.")
      })
      if (prepared.blob.size > MAX_IMAGE_BYTES) throw new Error("Still over 5 MB after optimising — try a smaller photo.")

      const ticket = await createUploadUrl({ propertyId, contentType: prepared.contentType, size: prepared.blob.size })
      if (!ticket.ok) throw new Error(ticket.error)

      patch(u.key, { stage: "uploading" })
      await uploadWithProgress(ticket.data.signedUrl, prepared.blob, (progress) => patch(u.key, { progress }))

      patch(u.key, { stage: "saving", progress: 100 })
      photoNumber.current += 1
      const res = await attachImage({
        propertyId,
        path: ticket.data.path,
        altText: `${propertyTitle} – photo ${photoNumber.current}`.slice(0, 200),
        width: prepared.width,
        height: prepared.height,
        blurDataUrl: prepared.blurDataUrl,
      })
      if (!res.ok) throw new Error(res.error)

      setImages((list) => [...list, res.data])
      setUploads((list) => list.filter((x) => x.key !== u.key))
    } catch (e) {
      patch(u.key, { stage: "error", error: e instanceof Error ? e.message : "Upload failed" })
    }
  }

  // One photo at a time: keeps memory low on phones and preserves the order the files were picked in.
  async function runQueue() {
    if (running.current) return
    running.current = true
    for (let next = queue.current.shift(); next; next = queue.current.shift()) await processOne(next)
    running.current = false
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    const accepted: Upload[] = []
    for (const file of Array.from(list)) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image.`)
        continue
      }
      if (file.size > MAX_ORIGINAL_BYTES) {
        toast.error(`${file.name} is larger than 30 MB.`)
        continue
      }
      accepted.push({ key: crypto.randomUUID(), file, stage: "queued", progress: 0 })
    }
    if (!accepted.length) return
    setUploads((prev) => [...prev, ...accepted])
    queue.current.push(...accepted)
    void runQueue()
  }

  function retry(u: Upload) {
    patch(u.key, { stage: "queued", progress: 0, error: undefined })
    queue.current.push(u)
    void runQueue()
  }

  function saveOrder(next: PropertyImage[]) {
    const previous = images
    setImages(next)
    startReorder(async () => {
      const res = await reorderImages({ propertyId, imageIds: next.map((i) => i.id) })
      if (!res.ok) {
        setImages(previous)
        toast.error(res.error)
      }
    })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = images.findIndex((i) => i.id === active.id)
    const to = images.findIndex((i) => i.id === over.id)
    if (from < 0 || to < 0) return
    saveOrder(arrayMove(images, from, to))
  }

  function makeCover(id: string) {
    const index = images.findIndex((i) => i.id === id)
    if (index > 0) {
      saveOrder(arrayMove(images, index, 0))
      toast.success("Cover photo updated.")
    }
  }

  async function saveAlt(image: PropertyImage, value: string) {
    const altText = value.trim()
    if (altText === (image.alt_text ?? "")) return
    const res = await updateAltText({ imageId: image.id, altText })
    if (!res.ok) return void toast.error(res.error)
    setImages((list) => list.map((i) => (i.id === image.id ? { ...i, alt_text: altText || null } : i)))
    toast.success("Photo description saved.", { duration: 1500 })
  }

  function confirmDelete() {
    const image = toDelete
    if (!image) return
    startDelete(async () => {
      const res = await deleteImage(image.id)
      if (!res.ok) return void toast.error(res.error)
      setImages((list) => list.filter((i) => i.id !== image.id))
      setToDelete(null)
      if (res.warning) toast.warning(res.warning)
      else toast.success("Photo deleted.")
    })
  }

  const position = (id: UniqueIdentifier) => images.findIndex((i) => i.id === id) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up photo ${position(active.id)} of ${images.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `Photo ${position(active.id)} is over position ${position(over.id)}.` : "Photo is not over a position.",
    onDragEnd: ({ over }) => (over ? `Photo dropped at position ${position(over.id)}.` : "Photo dropped."),
    onDragCancel: () => "Reordering cancelled.",
  }

  return (
    <div className="space-y-5">
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          addFiles(e.dataTransfer.files)
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          dragOver ? "border-gold bg-gold/10" : "border-border bg-background hover:border-primary/40 hover:bg-accent"
        )}
      >
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ""
          }}
        />
        <ImagePlus className="size-7 text-primary" aria-hidden />
        <span className="font-medium text-primary">Add photos</span>
        <span className="text-xs text-muted-foreground">
          Drop photos here or tap to choose. Large phone photos are resized automatically.
        </span>
      </label>

      {uploads.length ? (
        <ul className="space-y-2" aria-label="Uploads">
          {uploads.map((u) => (
            <li key={u.key} className="rounded-lg border bg-card px-3 py-2.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{u.file.name}</span>
                <span className={cn("shrink-0 text-xs", u.stage === "error" ? "text-destructive" : "text-muted-foreground")}>
                  {u.stage === "uploading" ? `${u.progress}%` : STAGE_LABEL[u.stage]}
                </span>
              </div>
              {u.stage === "error" ? (
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <p role="alert" className="text-xs text-destructive">
                    {u.error}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <Button size="xs" variant="outline" icon={RotateCcw} onClick={() => retry(u)}>
                      Retry
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      aria-label={`Dismiss ${u.file.name}`}
                      onClick={() => setUploads((list) => list.filter((x) => x.key !== u.key))}
                    >
                      <X />
                    </Button>
                  </div>
                </div>
              ) : (
                <Progress value={u.stage === "uploading" || u.stage === "saving" ? u.progress : 4} className="mt-2 h-1" />
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {images.length ? (
        <>
          <p className="text-xs text-muted-foreground">
            The first photo is the cover. Drag to reorder (on a phone, press and hold), or focus the handle and use the arrow keys.
          </p>
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable: "To reorder, press space or enter to pick up the photo, use the arrow keys to move it, then press space or enter to drop it. Press escape to cancel.",
              },
            }}
          >
            <SortableContext items={images.map((i) => i.id)} strategy={rectSortingStrategy}>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {images.map((image, index) => (
                  <SortableTile
                    key={image.id}
                    image={image}
                    index={index}
                    total={images.length}
                    onCover={makeCover}
                    onDelete={setToDelete}
                    onAltSave={saveAlt}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      ) : uploads.length ? null : (
        <p className="text-sm text-muted-foreground">No photos yet. Add at least one to publish this listing.</p>
      )}

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription>It is removed from the listing and from storage. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <Button variant="destructive-solid" isLoading={deleting} onClick={confirmDelete}>
              Delete photo
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SortableTile({
  image,
  index,
  total,
  onCover,
  onDelete,
  onAltSave,
}: {
  image: PropertyImage
  index: number
  total: number
  onCover: (id: string) => void
  onDelete: (image: PropertyImage) => void
  onAltSave: (image: PropertyImage, value: string) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: image.id,
  })
  const src = storageUrl(image.storage_path)

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "overflow-hidden rounded-lg border bg-card animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none",
        isDragging && "relative z-10 shadow-lift ring-2 ring-gold"
      )}
    >
      <div className="relative aspect-4/3 bg-muted">
        {src ? (
          <Image
            src={src}
            alt={image.alt_text ?? ""}
            fill
            sizes="(min-width: 1280px) 220px, (min-width: 640px) 30vw, 45vw"
            className="object-cover"
            placeholder={image.blur_data_url ? "blur" : "empty"}
            blurDataURL={image.blur_data_url ?? undefined}
          />
        ) : null}
        {index === 0 ? (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-sm bg-gold px-1.5 py-0.5 text-[0.7rem] font-semibold text-gold-foreground">
            <Star className="size-3 fill-current" aria-hidden /> Cover
          </span>
        ) : null}
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Photo ${index + 1} of ${total}. Reorder`}
          className="absolute top-2 right-2 grid size-8 cursor-grab touch-none place-items-center rounded-md bg-white/90 text-foreground shadow-soft hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
      </div>
      <div className="space-y-2 p-2">
        <Input
          defaultValue={image.alt_text ?? ""}
          onBlur={(e) => onAltSave(image, e.target.value)}
          maxLength={200}
          aria-label={`Description of photo ${index + 1}`}
          placeholder="Describe this photo"
          className="h-8 text-xs md:text-xs"
        />
        <div className="flex flex-wrap items-center justify-between gap-1">
          {index > 0 ? (
            <Button size="xs" variant="ghost" onClick={() => onCover(image.id)}>
              Set as cover
            </Button>
          ) : (
            <span className="px-2 text-xs text-muted-foreground">Main photo</span>
          )}
          <Button size="icon-xs" variant="ghost" aria-label={`Delete photo ${index + 1}`} tooltipLabel="Delete photo" onClick={() => onDelete(image)}>
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  )
}
