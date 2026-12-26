import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { storageUrl } from "@/lib/supabase/env"
import { FONT_WEIGHT, HEADING_SIZE, HERO_NAME_SIZE } from "@/lib/look"
import type { Look } from "@/lib/validations/content"
import { BrandText } from "@/components/shared/brand-text"
import { HeroParallax } from "./hero-parallax"
import { HeroSearch } from "./hero-search"

type Props = {
  companyName: string
  heading: string
  description: string | null
  imagePath: string | null
  cities: string[]
  contactHref: string
  look: Look
}

/**
 * Above-the-fold motion is CSS (`animate-rise`, `animate-ken-burns`) so it starts at first paint —
 * the hero never waits for JavaScript, and the image (the LCP element) is never transparent.
 */
export function Hero({ companyName, heading, description, imagePath, cities, contactHref, look }: Props) {
  const src = storageUrl(imagePath) ?? "/images/hero-demo.jpg"
  return (
    <section aria-labelledby="hero-heading" className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-navy-deep">
      <HeroParallax>
        <Image
          src={src}
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="animate-ken-burns object-cover"
        />
      </HeroParallax>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy-deep/45 to-navy-deep/30" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-navy-deep/60 to-transparent" />

      <div className="relative container-page pt-[calc(var(--header-height)+4rem)] pb-14 md:pb-20">
        <div className="max-w-3xl">
          <p
            className="animate-rise eyebrow flex items-center gap-3 text-gold"
            style={{ animationDelay: "120ms", fontSize: HERO_NAME_SIZE[look.hero_name_size] }}
          >
            <span aria-hidden className="hairline w-10" />
            <b style={{ fontWeight: FONT_WEIGHT[look.hero_name_weight] }}>{companyName}</b>
          </p>
          <h1
            id="hero-heading"
            className="animate-rise mt-6 text-display text-white"
            style={{ animationDelay: "220ms", fontSize: HEADING_SIZE[look.heading_size], fontWeight: FONT_WEIGHT[look.heading_weight] }}
          >
            {heading}
          </h1>
          {description ? (
            <p
              className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-white/80 md:text-lg"
              style={{ animationDelay: "380ms" }}
            >
              <BrandText text={description} name={companyName} />
            </p>
          ) : null}
          <div className="animate-rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "520ms" }}>
            <Button asChild variant="gold" size="xl">
              <Link href="/properties">
                Explore properties
                <ArrowRight className="transition-transform group-hover/button:translate-x-0.5" aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="light" size="xl">
              <Link href={contactHref}>Talk to an advisor</Link>
            </Button>
          </div>
        </div>
        <div className="animate-rise mt-12 max-w-4xl md:mt-16" style={{ animationDelay: "680ms" }}>
          <HeroSearch cities={cities} />
        </div>
      </div>
    </section>
  )
}
