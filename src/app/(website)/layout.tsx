import type { Metadata } from "next"
import { Suspense } from "react"
import { cacheLife, cacheTag } from "next/cache"

import { MotionProvider } from "@/components/motion/motion-provider"
import { SiteHeader, SiteHeaderView } from "@/components/website/site-header"
import { SiteFooter } from "@/components/website/site-footer"
import { WhatsAppFab } from "@/components/website/whatsapp-fab"
import { getSiteSettings } from "@/lib/data/settings"
import { absoluteUrl, metaDescription } from "@/lib/seo"
import { storageUrl } from "@/lib/supabase/env"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export async function generateMetadata(): Promise<Metadata> {
  "use cache"
  cacheLife("days")
  cacheTag("settings")
  const s = await getSiteSettings()
  const description = metaDescription(s.hero_description ?? s.about_description, `${s.company_name} — property portfolio.`)
  return {
    title: { default: `${s.company_name} — Homes, Villas & Commercial Property`, template: `%s | ${s.company_name}` },
    description,
    alternates: { canonical: absoluteUrl("/") },
    openGraph: {
      siteName: s.company_name,
      locale: "en_IN",
      type: "website",
      images: [{ url: storageUrl(s.hero_image_path) ?? absoluteUrl("/images/hero-demo.jpg") }],
    },
    icons: s.logo_path ? { icon: storageUrl(s.logo_path) ?? undefined } : undefined,
  }
}

export default async function WebsiteLayout({ children }: LayoutProps<"/">) {
  const s = await getSiteSettings()
  const wa = whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I would like to know more about your properties.`)
  const header = {
    companyName: s.company_name,
    logoPath: s.logo_path,
    whatsappHref: wa,
    phoneHref: telUrl(s.phone),
    phoneLabel: s.phone,
  }

  return (
    <MotionProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* usePathname() needs a Suspense boundary on routes with dynamic params (/properties/[slug]). */}
      <Suspense fallback={<SiteHeaderView {...header} pathname={null} />}>
        <SiteHeader {...header} />
      </Suspense>
      <main id="main" className="min-h-[70dvh]">
        {children}
      </main>
      <SiteFooter />
      {wa ? (
        <Suspense fallback={null}>
          <WhatsAppFab href={wa} />
        </Suspense>
      ) : null}
    </MotionProvider>
  )
}
