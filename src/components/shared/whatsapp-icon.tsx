import { MessageCircle } from "lucide-react"

/** lucide v1 ships no brand icons; a chat bubble plus the WhatsApp green reads clearly enough. */
export function WhatsAppIcon({ className }: { className?: string }) {
  return <MessageCircle className={className} aria-hidden />
}
