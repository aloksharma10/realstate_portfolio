"use client"

// Ported from lorrigo-v2 packages/ui/src/components/modal.tsx: a Radix Dialog on desktop that becomes a
// Vaul bottom drawer on phones. Changes: a real (optionally visually hidden) title for screen readers
// instead of the generic "Modal", and no route-intercept / multi-selector special cases.
import * as React from "react"
import { cn } from "cn"
import { Dialog as DialogPrimitive, VisuallyHidden } from "radix-ui"
import { Drawer } from "vaul"
import { XIcon } from "lucide-react"

import { useIsMobile } from "@/hooks/use-media-query"

type ModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /** Show the title visually (default) or only to assistive tech. */
  hideTitle?: boolean
  className?: string
  children: React.ReactNode
}

export function Modal({ open, onOpenChange, title, description, hideTitle, className, children }: ModalProps) {
  const isMobile = useIsMobile()

  const heading = (
    <div className={cn("px-6 pt-5", hideTitle && "sr-only")}>
      <h2 className="text-subtitle text-primary">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  )

  if (isMobile) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-navy-deep/40 backdrop-blur-[2px]" />
          <Drawer.Content
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-xl border-t bg-background outline-none",
              className
            )}
          >
            <div className="mx-auto my-3 h-1 w-12 shrink-0 rounded-full bg-border" aria-hidden />
            <Drawer.Title asChild>
              <div>{heading}</div>
            </Drawer.Title>
            {description ? (
              <VisuallyHidden.Root>
                <Drawer.Description>{description}</Drawer.Description>
              </VisuallyHidden.Root>
            ) : null}
            <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">{children}</div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    )
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy-deep/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-0 z-50 m-auto h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border bg-background shadow-lift outline-none",
            "duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none",
            className
          )}
        >
          <DialogPrimitive.Title asChild>
            <div>{heading}</div>
          </DialogPrimitive.Title>
          {description ? (
            <VisuallyHidden.Root>
              <DialogPrimitive.Description>{description}</DialogPrimitive.Description>
            </VisuallyHidden.Root>
          ) : null}
          <DialogPrimitive.Close
            className="absolute top-4 right-4 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            aria-label="Close"
          >
            <XIcon className="size-4" />
          </DialogPrimitive.Close>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
