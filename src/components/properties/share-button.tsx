"use client"

import { Share2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

/** Native share sheet on phones; copies the link elsewhere. */
export function ShareButton({ title, url }: { title: string; url: string }) {
  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url })
      } catch {
        // dismissed by the user — nothing to do
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copied to clipboard")
    } catch {
      toast.error("Could not copy the link")
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={share} icon={Share2} className="h-9">
      Share
    </Button>
  )
}
