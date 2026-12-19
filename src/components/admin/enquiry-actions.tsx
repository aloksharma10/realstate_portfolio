"use client"

import { useState, useTransition } from "react"
import { Check, RotateCcw, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { deleteEnquiry, setEnquiryStatus } from "@/lib/actions/enquiries"

export function EnquiryActions({ id, name, status }: { id: string; name: string; status: string }) {
  const [pending, startTransition] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const handled = status === "handled"

  const toggle = () =>
    startTransition(async () => {
      const res = await setEnquiryStatus({ id, status: handled ? "new" : "handled" })
      if (!res.ok) toast.error(res.error)
      else toast.success(handled ? "Marked as new." : "Marked as handled.")
    })

  const remove = () =>
    startTransition(async () => {
      const res = await deleteEnquiry(id)
      if (!res.ok) return void toast.error(res.error)
      setConfirmOpen(false)
      toast.success("Enquiry deleted.")
    })

  return (
    <>
      <Button size="sm" variant={handled ? "ghost" : "outline"} icon={handled ? RotateCcw : Check} isLoading={pending && !confirmOpen} onClick={toggle}>
        {handled ? "Mark as new" : "Mark handled"}
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label={`Delete enquiry from ${name}`} tooltipLabel="Delete" onClick={() => setConfirmOpen(true)}>
        <Trash2 />
      </Button>
      <AlertDialog open={confirmOpen} onOpenChange={(o) => !pending && setConfirmOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the enquiry from {name}?</AlertDialogTitle>
            <AlertDialogDescription>Their message and contact details will be removed permanently.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button variant="destructive-solid" isLoading={pending} onClick={remove}>
              Delete enquiry
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
