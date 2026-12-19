"use client"

import Link from "next/link"
import { useOptimistic, useState, useTransition } from "react"
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { deleteDemoProperties, deleteProperty, setPublished } from "@/lib/actions/properties"

/** Optimistic publish toggle: flips instantly, rolls back with a toast if the server refuses. */
export function PublishSwitch({
  id,
  title,
  published,
  hasPhotos,
}: {
  id: string
  title: string
  published: boolean
  hasPhotos: boolean
}) {
  const [optimistic, setOptimistic] = useOptimistic(published)
  const [pending, startTransition] = useTransition()
  const blocked = !published && !hasPhotos

  return (
    <div className="flex flex-col items-start gap-1">
      <Switch
        checked={optimistic}
        disabled={pending || blocked}
        aria-label={`Show “${title}” on the website`}
        onCheckedChange={(next) =>
          startTransition(async () => {
            setOptimistic(next)
            const res = await setPublished(id, next)
            if (!res.ok) toast.error(res.error)
            else toast.success(next ? "Published — it is now live on the website." : "Unpublished — hidden from the website.")
          })
        }
      />
      {blocked ? <span className="text-[0.7rem] leading-tight text-muted-foreground">Needs a photo</span> : null}
    </div>
  )
}

export function PropertyRowMenu({ id, title, slug, published }: { id: string; title: string; slug: string; published: boolean }) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  const remove = () =>
    startTransition(async () => {
      const res = await deleteProperty(id)
      if (!res.ok) return void toast.error(res.error)
      setConfirmOpen(false)
      if (res.warning) toast.warning(res.warning)
      else toast.success(`“${title}” was deleted.`)
    })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${title}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem asChild>
            <Link href={`/admin/properties/${id}/edit`}>
              <Pencil /> Edit
            </Link>
          </DropdownMenuItem>
          {published ? (
            <DropdownMenuItem asChild>
              <a href={`/properties/${slug}`} target="_blank" rel="noreferrer">
                <ExternalLink /> View on website
              </a>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => !pending && setConfirmOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the listing and all of its photos. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button variant="destructive-solid" isLoading={pending} onClick={remove}>
              Delete property
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/** Handover helper: one click removes every sample listing created by the demo seed script. */
export function RemoveDemoButton({ count }: { count: number }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  const run = () =>
    startTransition(async () => {
      const res = await deleteDemoProperties()
      if (!res.ok) return void toast.error(res.error)
      setOpen(false)
      toast.success(`Removed ${res.data.count} demo listing${res.data.count === 1 ? "" : "s"}.`)
      if (res.warning) toast.warning(res.warning)
    })

  return (
    <>
      <Button variant="outline" icon={Trash2} onClick={() => setOpen(true)}>
        Remove demo listings ({count})
      </Button>
      <AlertDialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove all {count} demo listings?</AlertDialogTitle>
            <AlertDialogDescription>
              Deletes every sample property marked “Demo” and its photos. Your own listings are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button variant="destructive-solid" isLoading={pending} onClick={run}>
              Remove demo listings
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
