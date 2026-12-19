import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { JsonLd } from "@/components/shared/json-ld"
import { PropertyGrid } from "@/components/properties/property-grid"
import { Hero } from "@/components/website/hero"
import { SectionHeading } from "@/components/website/section-heading"
import { AboutSection, ContactBand, Testimonials, WhyChooseUs } from "@/components/website/home-sections"
import { getCities, getFeaturedProperties, searchProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { agentSchema } from "@/lib/structured-data"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export default async function HomePage() {
  const [settings, featured, cities] = await Promise.all([getSiteSettings(), getFeaturedProperties(6), getCities()])
  // Nothing marked featured yet? Show the newest listings so the section is never empty.
  const showcase = featured.length ? featured : (await searchProperties({ sort: "newest", page: 1 })).items.slice(0, 6)
  const content = settings.page_content
  const wa = whatsappUrl(settings.whatsapp_number, `Hello ${settings.company_name}, I'm looking for a property.`)

  return (
    <>
      <JsonLd data={agentSchema(settings)} />
      <Hero
        companyName={settings.company_name}
        heading={settings.hero_heading || "Find a home that fits the way you live"}
        description={settings.hero_description}
        imagePath={settings.hero_image_path}
        cities={cities}
        contactHref="/contact"
      />

      {showcase.length ? (
        <section aria-labelledby="featured-heading" className="py-24 md:py-32">
          <div className="container-page">
            <SectionHeading
              eyebrow={featured.length ? "Featured" : "Latest listings"}
              title="Selected properties"
              description="A curated look at homes and spaces currently in our portfolio."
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
        companyName={settings.company_name}
        description={settings.about_description}
        imagePath={settings.about_image_path}
        stats={content.stats}
      />
      <WhyChooseUs items={content.why_choose_us} />
      <Testimonials items={content.testimonials} />
      <ContactBand whatsappHref={wa} phoneHref={telUrl(settings.phone)} phone={settings.phone} />
    </>
  )
}
