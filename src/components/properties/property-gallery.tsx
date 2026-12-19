"use client"

import { useCallback, useState } from "react"
import Image from "next/image"
import { AnimatePresence, LazyMotion, m } from "motion/react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { cn } from "cn"
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react"

import { PropertyPhoto } from "./property-photo"
import { storageUrl } from "@/lib/supabase/env"
import { EASE } from "@/lib/motion"
import type { PropertyImage } from "@/types"

const loadDomMax = () => import("@/components/motion/dom-max").then((mod) => mod.default)

/**
 * Desktop: 1 large + 4 small mosaic. Mobile: swipeable scroll-snap strip (native, no JS needed).
 * Either opens a full-screen lightbox with swipe, arrow keys and a thumbnail rail.
 */
export function PropertyGallery({ images, title }: { images: PropertyImage[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const show = (i: number) => {
    setIndex(i)
    setOpen(true)
  }

  if (!images.length) {
    return (
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        <PropertyPhoto image={null} fallbackAlt={title} sizes="100vw" />
      </div>
    )
  }

  const alt = (img: PropertyImage, i: number) => img.alt_text || `${title} — photo ${i + 1}`
  const mosaic = images.slice(0, 5)

  return (
    <>
      {/* Mobile strip */}
      <div className="relative -mx-5 md:hidden">
        <ul className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" aria-label="Photos">
          {images.map((img, i) => (
            <li key={img.id} className="relative aspect-[4/3] w-full shrink-0 snap-center">
              <button type="button" onClick={() => show(i)} className="absolute inset-0" aria-label={`Open photo ${i + 1} of ${images.length}`}>
                <PropertyPhoto image={img} fallbackAlt={alt(img, i)} sizes="100vw" preload={i === 0} />
              </button>
            </li>
          ))}
        </ul>
        <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-navy-deep/70 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
          {images.length} photos · swipe
        </span>
      </div>

      {/* Desktop mosaic */}
      <div
        className={cn(
          "hidden h-[min(62vh,560px)] gap-2 md:grid",
          mosaic.length === 1 && "grid-cols-1",
          mosaic.length === 2 && "grid-cols-2",
          mosaic.length >= 3 && "grid-cols-4 grid-rows-2"
        )}
      >
        {mosaic.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => show(i)}
            aria-label={`Open photo ${i + 1} of ${images.length}`}
            className={cn(
              "group relative overflow-hidden bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              mosaic.length >= 3 && i === 0 && "col-span-2 row-span-2",
              mosaic.length === 3 && i > 0 && "col-span-2",
              mosaic.length === 4 && i === 3 && "col-span-2"
            )}
          >
            <PropertyPhoto
              image={img}
              fallbackAlt={alt(img, i)}
              sizes={i === 0 ? "(min-width: 1280px) 640px, 50vw" : "(min-width: 1280px) 320px, 25vw"}
              preload={i === 0}
              className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <span aria-hidden className="absolute inset-0 bg-navy-deep/0 transition-colors duration-500 group-hover:bg-navy-deep/10" />
            {i === mosaic.length - 1 && images.length > 1 ? (
              <span className="absolute right-4 bottom-4 flex items-center gap-2 bg-white/95 px-3.5 py-2 text-xs font-semibold tracking-wide text-primary shadow-soft">
                <Expand className="size-3.5" aria-hidden />
                View all {images.length} photos
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <Lightbox images={images} title={title} open={open} onOpenChange={setOpen} index={index} setIndex={setIndex} alt={alt} />
    </>
  )
}

function Lightbox({
  images,
  title,
  open,
  onOpenChange,
  index,
  setIndex,
  alt,
}: {
  images: PropertyImage[]
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
  index: number
  setIndex: (i: number) => void
  alt: (img: PropertyImage, i: number) => string
}) {
  const [direction, setDirection] = useState(0)
  const count = images.length
  const go = useCallback(
    (delta: number) => {
      setDirection(delta)
      setIndex((index + delta + count) % count)
    },
    [index, count, setIndex]
  )
  const current = images[index]
  const src = storageUrl(current?.storage_path)

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy-deep/95 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] motion-reduce:animate-none"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1)
            if (e.key === "ArrowLeft") go(-1)
          }}
        >
          <DialogPrimitive.Title className="sr-only">{title} — photos</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Use the arrow keys or swipe to move between photos.
          </DialogPrimitive.Description>

          <div className="flex items-center justify-between px-5 py-4 text-white/80">
            <p className="text-sm tabular-nums" aria-live="polite">
              {index + 1} / {count}
            </p>
            <DialogPrimitive.Close className="rounded-full p-2 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40 focus-visible:outline-none" aria-label="Close gallery">
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>

          <LazyMotion features={loadDomMax}>
            <div className="relative flex-1 overflow-hidden">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                {src ? (
                  <m.div
                    key={current.id}
                    custom={direction}
                    variants={{
                      enter: (d: number) => ({ opacity: 0, x: d * 80 }),
                      center: { opacity: 1, x: 0 },
                      exit: (d: number) => ({ opacity: 0, x: d * -80 }),
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.45, ease: EASE }}
                    drag={count > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.35}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -80 || info.velocity.x < -400) go(1)
                      else if (info.offset.x > 80 || info.velocity.x > 400) go(-1)
                    }}
                    className="absolute inset-0 cursor-grab px-4 active:cursor-grabbing md:px-20"
                  >
                    <Image
                      src={src}
                      alt={alt(current, index)}
                      fill
                      sizes="100vw"
                      className="pointer-events-none object-contain select-none"
                      placeholder={current.blur_data_url ? (current.blur_data_url as `data:image/${string}`) : "empty"}
                      draggable={false}
                    />
                  </m.div>
                ) : null}
              </AnimatePresence>

              {count > 1 ? (
                <>
                  <LightboxArrow side="left" onClick={() => go(-1)} />
                  <LightboxArrow side="right" onClick={() => go(1)} />
                </>
              ) : null}
            </div>
          </LazyMotion>

          {count > 1 ? (
            <ul className="flex justify-center gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none]" aria-label="Thumbnails">
              {images.map((img, i) => (
                <li key={img.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDirection(i > index ? 1 : -1)
                      setIndex(i)
                    }}
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === index}
                    className={cn(
                      "relative block h-14 w-20 overflow-hidden transition-all duration-300 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                      i === index ? "opacity-100 ring-2 ring-gold" : "opacity-45 hover:opacity-80"
                    )}
                  >
                    <PropertyPhoto image={img} fallbackAlt="" sizes="80px" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function LightboxArrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={cn(
        "absolute top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-white/5 text-white backdrop-blur-sm transition-colors hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/40 focus-visible:outline-none md:grid",
        side === "left" ? "left-5" : "right-5"
      )}
    >
      <Icon className="size-5" />
    </button>
  )
}
