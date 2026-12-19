import { Phone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"

/** Sticky price + actions bar for phones on the property page (rendered outside transformed wrappers). */
export function MobileCtaBar({
  price,
  whatsappHref,
  phoneHref,
}: {
  price: string
  whatsappHref: string | null
  phoneHref: string | null
}) {
  if (!whatsappHref && !phoneHref) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(23_43_77/0.25)] backdrop-blur-md lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[0.65rem] tracking-[0.16em] text-muted-foreground uppercase">Price</p>
          <p className="truncate font-display text-xl leading-tight font-medium text-primary">{price}</p>
        </div>
        {phoneHref ? (
          <Button asChild variant="outline" size="icon-lg" aria-label="Call">
            <a href={phoneHref}>
              <Phone />
            </a>
          </Button>
        ) : null}
        {whatsappHref ? (
          <Button asChild variant="whatsapp" size="lg">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-4" />
              WhatsApp
            </a>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
