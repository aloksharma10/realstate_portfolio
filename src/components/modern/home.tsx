import Form from "next/form"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"

import { Reveal } from "@/components/motion/reveal"
import { BrandText } from "@/components/shared/brand-text"
import { JsonLd } from "@/components/shared/json-ld"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/constants"
import { getCities, getFeaturedProperties, getTypeCounts, searchProperties } from "@/lib/data/properties"
import { getSiteSettings } from "@/lib/data/settings"
import { FALLBACK } from "@/lib/content-defaults"
import { emi } from "@/lib/emi"
import { formatPriceFull, formatPriceShort } from "@/lib/format"
import { agentSchema, websiteSchema } from "@/lib/structured-data"
import { storageUrl } from "@/lib/supabase/env"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { BrowseByType } from "./browse"
import { ModernPropertyGrid } from "./property-card"
import { EnquiryPanel, Faq, GuidesSection, LoanSection, Reasons, Services, Stats, Steps } from "./sections"
import { SectionTitle } from "./ui"

/**
 * Search first, then listings. All words, lists and photos come from Admin → Settings and start with the content in
 * content-defaults.ts, so the page is complete from day one. Listings, reviews and numbers appear once they exist.
 */
export async function ModernHome() {
  const [settings, featured, newest, cities, types] = await Promise.all([
    getSiteSettings(),
    getFeaturedProperties(8),
    searchProperties({ sort: "newest", page: 1 }),
    getCities(),
    getTypeCounts(),
  ])
  const c = settings.page_content.modern
  const { photos } = settings.page_content
  const loan = c.loan.price * (1 - c.loan.down / 100)
  const pool = featured.length ? featured : newest.items
  // Rows of four on desktop: show 8 or 4 rather than leaving one card alone on a second row.
  const showcase = pool.slice(0, pool.length >= 8 ? 8 : 4)
  const wa = whatsappUrl(settings.whatsapp_number, `Hello ${settings.company_name}, I'm looking for a property.`)

  return (
    <>
      <JsonLd data={websiteSchema(settings)} />
      <JsonLd data={agentSchema(settings)} />

      <section aria-labelledby="hero-heading" className="bg-secondary">
        <div className="container-page grid gap-10 pt-10 pb-12 lg:grid-cols-[1.08fr_1fr] lg:gap-14 lg:py-14">
          {/* CSS motion, so nothing here waits for JavaScript. The photo (the largest element) never fades. */}
          <div className="animate-rise self-center">
            <h1
              id="hero-heading"
              className="text-[clamp(2.5rem,1.7rem+3.4vw,4.25rem)] leading-[1.03] font-bold tracking-[-0.04em]"
            >
              {settings.hero_heading || FALLBACK.modern.hero_heading}
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">
              <BrandText text={settings.hero_description || FALLBACK.modern.hero_description} name={settings.company_name} />
            </p>
            <SearchCard cities={cities} available={types.reduce((sum, t) => sum + t.count, 0)} />
            {c.popular.length ? (
              <nav aria-label="Popular searches" className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <span className="text-muted-foreground">Popular:</span>
                {c.popular.map((l, i) => (
                  <Link
                    key={i}
                    href={l.href}
                    className="rounded-sm font-medium underline decoration-foreground/25 underline-offset-4 hover:text-primary hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted lg:aspect-auto lg:min-h-[36rem]">
            <Image
              src={storageUrl(settings.hero_image_path) ?? "/images/modern/hero.jpg"}
              alt=""
              fill
              preload
              fetchPriority="high"
              sizes="(min-width: 1280px) 580px, (min-width: 1024px) 46vw, 100vw"
              className="object-cover"
            />
            {c.show.loan ? (
              <Link
                href="/#emi-calculator"
                className="group absolute right-4 bottom-4 left-4 flex items-center gap-4 rounded-2xl bg-white p-4 text-foreground shadow-lift focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none sm:right-auto sm:max-w-sm sm:p-5"
              >
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">
                    {formatPriceShort(loan)} loan for {c.loan.years} {c.loan.years === 1 ? "year" : "years"} at {c.loan.rate}%
                  </span>
                  <span className="mt-0.5 block text-lg font-bold tracking-tight">
                    About {formatPriceFull(Math.round(emi(loan, c.loan.rate, c.loan.years)))} a month
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-primary group-hover:underline">Work out yours</span>
                </span>
                <ArrowRight aria-hidden className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {showcase.length ? (
        <section aria-labelledby="listings-heading" className="container-page pt-16 md:pt-24">
          <SectionTitle
            id="listings-heading"
            title={featured.length ? c.texts.home_featured_title : c.texts.home_newest_title}
            action={
              <Button asChild variant="outline" size="lg" className="rounded-full">
                <Link href="/properties">
                  See all {newest.total} <ArrowRight aria-hidden />
                </Link>
              </Button>
            }
          />
          <ModernPropertyGrid properties={showcase} />
        </section>
      ) : null}

      <BrowseByType c={c} photos={photos} counts={new Map(types.map((t) => [t.type, t.count]))} />
      <Steps c={c} />
      <Services c={c} />
      <LoanSection c={c} />
      <GuidesSection c={c} photo={photos.guides} />

      <Reasons id="why-heading" title={c.texts.why_title} items={settings.page_content.why_choose_us} />

      {settings.about_description ? (
        <section aria-labelledby="about-heading" className="container-page grid items-center gap-10 py-16 md:py-24 lg:grid-cols-2 lg:gap-16">
          <Reveal className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
            <Image
              src={storageUrl(settings.about_image_path) ?? "/images/modern/about.jpg"}
              alt=""
              fill
              sizes="(min-width: 1024px) 46vw, 100vw"
              className="object-cover"
            />
          </Reveal>
          <Reveal className="space-y-6">
            <h2 id="about-heading" className="text-3xl leading-tight font-bold tracking-[-0.025em] md:text-4xl">
              {c.texts.about_title}
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">{settings.about_description.split(/\n{2,}/)[0]}</p>
            <Stats items={settings.page_content.stats} />
            <Button asChild variant="outline" size="lg" className="rounded-full">
              <Link href="/about">
                More about us <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Reveal>
        </section>
      ) : null}

      {/* Only real testimonials the owner entered in Settings; the section does not exist without them. */}
      {settings.page_content.testimonials.length ? (
        <section aria-labelledby="testimonials-heading" className="container-page py-16 md:py-24">
          <SectionTitle id="testimonials-heading" title={c.texts.testimonials_title} />
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {settings.page_content.testimonials.slice(0, 6).map((t) => (
              <li key={t.name + t.quote.slice(0, 20)}>
                <figure className="flex h-full flex-col rounded-2xl border p-6">
                  <blockquote className="flex-1 leading-relaxed">{t.quote}</blockquote>
                  <figcaption className="mt-5 text-sm">
                    <span className="block font-semibold">{t.name}</span>
                    {t.location ? <span className="text-muted-foreground">{t.location}</span> : null}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Faq c={c} />
      <EnquiryPanel c={c} whatsappHref={wa} phoneHref={telUrl(settings.phone)} phone={settings.phone} />
    </>
  )
}

/** A plain GET form to /properties (next/form), so it works before JavaScript loads. */
function SearchCard({ cities, available }: { cities: string[]; available: number }) {
  return (
    <Form action="/properties" className="mt-8 grid max-w-xl gap-4 rounded-2xl border bg-card p-4 shadow-lift sm:grid-cols-2 sm:p-5">
      <fieldset className="col-span-full grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        <legend className="sr-only">Buy or rent</legend>
        {[
          { value: "sale", label: "Buy" },
          { value: "rent", label: "Rent" },
        ].map((o, i) => (
          <label key={o.value} className="relative cursor-pointer">
            <input type="radio" name="listing" value={o.value} defaultChecked={i === 0} className="peer sr-only" />
            <span className="block rounded-lg py-2.5 text-center text-sm font-semibold text-muted-foreground transition-colors peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-soft peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
              {o.label}
            </span>
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">City</span>
        <NativeSelect name="city" defaultValue="">
          <option value="">Any city</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </NativeSelect>
      </label>
      <label className="grid gap-1.5">
        <span className="text-sm font-medium">Property type</span>
        <NativeSelect name="type" defaultValue="">
          <option value="">Any type</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </label>
      <Button type="submit" size="xl" icon={Search} className="col-span-full">
        Search
      </Button>
      {available ? (
        <p className="col-span-full -mt-1 text-center text-sm text-muted-foreground">
          {available} {available === 1 ? "property" : "properties"} available right now
        </p>
      ) : null}
    </Form>
  )
}
