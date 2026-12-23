import type { Metadata, Viewport } from "next"
import { Cormorant_Garamond, Geist } from "next/font/google"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { SITE_URL } from "@/lib/seo"
import { IS_MODERN, SITE, SITES } from "@/lib/site"
import "./globals.css"

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" })
const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
})

// Static on purpose: /_not-found inherits root metadata, so it must not read data.
// Company-specific titles come from the (website) layout's generateMetadata.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITES[SITE].name, template: `%s | ${SITES[SITE].name}` },
  description: "Hand-picked homes, villas and commercial spaces.",
}

export const viewport: Viewport = {
  themeColor: IS_MODERN ? "#ffffff" : "#172b4d",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions add classes to <html> before React loads. It covers this tag only.
    // data-scroll-behavior: lets Next jump to the top on navigation despite the CSS smooth scrolling.
    <html lang="en-IN" className={`${sans.variable} ${display.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-dvh">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  )
}
