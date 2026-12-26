import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ModernHome } from "@/components/modern/home"
import { JsonLd } from "@/components/shared/json-ld"
import { PropertyGrid } from "@/components/properties/property-grid"
import { Hero } from "@/components/website/hero"
import { SectionHeading } from "@/components/website/section-heading"
import { AboutSection, ContactBand, Questions, Testimonials, WhyChooseUs } from "@/components/website/home-sections"
import { FALLBACK } from "@/lib/content-defaults"
import { getCities, getFeaturedProperties, searchProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { IS_MODERN } from "@/lib/site"
import { agentSchema, websiteSchema } from "@/lib/structured-data"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export default async function HomePage() {
  if (IS_MODERN) return <ModernHome />

  const [settings, featured, cities] = await Promise.all([getSiteSettings(), getFeaturedProperties(6), getCities()])
  // Nothing marked featured yet? Show the newest listings so the section is never empty.
  const showcase = featured.length ? featured : (await searchProperties({ sort: "newest", page: 1 })).items.slice(0, 6)
  const content = settings.page_content
  const { texts } = content.classic
  const wa = whatsappUrl(settings.whatsapp_number, `Hello ${settings.company_name}, I'm looking for a property.`)

  return (
    <>
      <JsonLd data={websiteSchema(settings)} />
      <JsonLd data={agentSchema(settings)} />
      <Hero
        companyName={settings.company_name}
        heading={settings.hero_heading || FALLBACK.classic.hero_heading}
        description={settings.hero_description}
        imagePath={settings.hero_image_path}
        cities={cities}
        contactHref="/contact"
        look={settings.page_content.look}
      />

      {showcase.length ? (
        <section aria-labelledby="featured-heading" className="py-24 md:py-32">
          <div className="container-page">
            <SectionHeading
              id="featured-heading"
              eyebrow={featured.length ? texts.home_featured_label : texts.home_newest_label}
              title={texts.home_listings_title}
              description={texts.home_listings_text || undefined}
              className="mb-14"
              action={
                <Button asChild variant="outline" size="lg">
                  <Link href="/properties">
                    View all properties <ArrowRight aria-hidden />
                  </Link>
                </Button>
              }
            />
            <PropertyGrid properties={showcase} />
          </div>
        </section>
      ) : null}

      <AboutSection
        texts={texts}
        companyName={settings.company_name}
        description={settings.about_description}
        imagePath={settings.about_image_path}
        stats={content.stats}
      />
      <WhyChooseUs texts={texts} items={content.why_choose_us} />
      <Testimonials texts={texts} items={content.testimonials} />
      <Questions texts={texts} items={content.classic.faqs} />
      <ContactBand texts={texts} whatsappHref={wa} phoneHref={telUrl(settings.phone)} phone={settings.phone} />
    </>
  )
}
