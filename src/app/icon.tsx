import { brandIcon } from "@/lib/brand-icon"

// 192 = 4 × 48: Google wants a square favicon in multiples of 48px, and browsers scale it down for the tab.
export const size = { width: 192, height: 192 }
export const contentType = "image/png"

export default function Icon() {
  return brandIcon(size.width)
}
