import Link from "next/link"
import { SearchX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"

export function EmptyResults({ whatsappHref }: { whatsappHref: string | null }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full border border-gold/40 text-gold-ink">
        <SearchX className="size-7" aria-hidden />
      </span>
      <h2 className="mt-6 text-subtitle text-primary">No properties match these filters</h2>
      <p className="mt-3 text-muted-foreground">
        Try widening your search — or tell us what you are looking for and we will shortlist options for you.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild variant="outline" size="lg">
          <Link href="/properties">Clear filters</Link>
        </Button>
        {whatsappHref ? (
          <Button asChild variant="whatsapp" size="lg">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-4" />
              Tell us what you need
            </a>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
