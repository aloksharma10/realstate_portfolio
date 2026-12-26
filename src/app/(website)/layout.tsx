import type { Metadata } from "next"
import { Suspense } from "react"
import { cacheLife, cacheTag } from "next/cache"

import { MotionProvider } from "@/components/motion/motion-provider"
import { ModernFooter } from "@/components/modern/site-footer"
import { ModernHeader, ModernHeaderView } from "@/components/modern/site-header"
import { SiteHeader, SiteHeaderView } from "@/components/website/site-header"
import { SiteFooter } from "@/components/website/site-footer"
import { WhatsAppFab } from "@/components/website/whatsapp-fab"
import { FALLBACK } from "@/lib/content-defaults"
import { getSiteSettings } from "@/lib/data/settings"
import { absoluteUrl, metaDescription } from "@/lib/seo"
import { IS_MODERN, LAYOUT } from "@/lib/site"
import { storageUrl } from "@/lib/supabase/env"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

const [Header, HeaderView, Footer] = IS_MODERN
  ? [ModernHeader, ModernHeaderView, ModernFooter]
  : [SiteHeader, SiteHeaderView, SiteFooter]

export async function generateMetadata(): Promise<Metadata> {
  "use cache"
  cacheLife("content")
  cacheTag("settings")
  const s = await getSiteSettings()
  const { seo_tagline } = s.page_content[LAYOUT].texts
  const { google_verification } = s.page_content.seo
  const description = metaDescription(s.hero_description || s.about_description || FALLBACK[LAYOUT].hero_description, `${s.company_name} — property portfolio.`)
  return {
    title: { absolute: `${s.company_name} — ${seo_tagline}`, template: `%s | ${s.company_name}` },
    description,
    alternates: { canonical: absoluteUrl("/") },
    // Pages set their own openGraph (pageMetadata), which replaces this one whole, so this url is the homepage's.
    openGraph: {
      url: absoluteUrl("/"),
      siteName: s.company_name,
      locale: "en_IN",
      type: "website",
      images: [{ url: storageUrl(s.hero_image_path) ?? absoluteUrl(IS_MODERN ? "/images/modern/hero.jpg" : "/images/hero-demo.jpg") }],
    },
    // The browser-tab icon comes from app/icon.tsx and app/apple-icon.tsx.
    verification: google_verification ? { google: google_verification } : undefined,
  }
}

export default async function WebsiteLayout({ children }: LayoutProps<"/">) {
  const s = await getSiteSettings()
  const wa = whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I would like to know more about your properties.`)
  const header = {
    companyName: s.company_name,
    logoPath: s.logo_path,
    logoLook: s.page_content.look,
    whatsappHref: wa,
    phoneHref: telUrl(s.phone),
    phoneLabel: s.phone,
    showGuides: s.page_content.modern.show.guides && s.page_content.modern.guides.length > 0,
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
      <Suspense fallback={<HeaderView {...header} pathname={null} />}>
        <Header {...header} />
      </Suspense>
      {/* data-layout switches the colours, corners and type in globals.css. */}
      <main id="main" data-layout={LAYOUT} className="min-h-[70dvh]">
        {children}
      </main>
      <Footer />
      {wa ? (
        <Suspense fallback={null}>
          <WhatsAppFab href={wa} />
        </Suspense>
      ) : null}
    </MotionProvider>
  )
}
