import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Award, Building2, Headset, Phone, Plus, ShieldCheck, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CountUp } from "@/components/motion/count-up"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { storageUrl } from "@/lib/supabase/env"
import { BrandText } from "@/components/shared/brand-text"
import type { PageContent } from "@/lib/validations/settings"
import { SectionHeading } from "./section-heading"

type Texts = PageContent["classic"]["texts"]

export const FEATURE_ICONS: LucideIcon[] = [ShieldCheck, Award, Building2, Headset]

export function AboutSection({
  texts,
  companyName,
  description,
  imagePath,
  stats,
}: {
  texts: Texts
  companyName: string
  description: string | null
  imagePath: string | null
  stats: PageContent["stats"]
}) {
  const src = storageUrl(imagePath) ?? "/images/about-demo.jpg"
  return (
    <section aria-labelledby="about-heading" className="py-24 md:py-32">
      <div className="container-page grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg sm:aspect-[5/4] lg:aspect-[4/5]">
            <Image src={src} alt={`${companyName} — interiors from our portfolio`} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div aria-hidden className="absolute -right-4 -bottom-4 -z-10 hidden h-2/3 w-2/3 rounded-lg border border-gold/60 md:block" />
        </Reveal>
        <div>
          <Reveal className="space-y-6">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden className="hairline w-8" />
              {texts.home_about_label}
            </p>
            <h2 id="about-heading" className="text-title text-primary">
              {texts.home_about_title}
            </h2>
            {description ? (
              <div className="space-y-4 text-base leading-relaxed text-muted-foreground md:text-lg">
                {description.split(/\n{2,}/).map((para) => (
                  <p key={para.slice(0, 32)}>
                    <BrandText text={para} name={companyName} />
                  </p>
                ))}
              </div>
            ) : null}
            <Button asChild variant="outline" size="lg" className="mt-2">
              <Link href="/about">
                Our story <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Reveal>
          {stats.length ? (
            <Stagger as="ul" className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
              {stats.map((s) => (
                <StaggerItem as="li" key={s.label} className="bg-background p-6">
                  <CountUp value={s.value} className="block font-display text-4xl text-primary md:text-5xl" />
                  <span className="mt-2 block text-sm text-muted-foreground">{s.label}</span>
                </StaggerItem>
              ))}
            </Stagger>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export function WhyChooseUs({ texts, items }: { texts: Texts; items: PageContent["why_choose_us"] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="why-heading" className="bg-secondary/70 py-24 md:py-32">
      <div className="container-page">
        <SectionHeading
          id="why-heading"
          eyebrow={texts.why_label}
          title={texts.why_title}
          align="center"
          className="mb-16"
        />
        <Stagger as="ul" className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => {
            const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
            return (
              <StaggerItem
                as="li"
                key={item.title}
                className="group bg-background p-8 transition-colors duration-500 hover:bg-primary"
              >
                <span className="grid size-12 place-items-center rounded-md border border-gold/50 text-gold-ink transition-colors duration-500 group-hover:border-gold group-hover:text-gold">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 font-display text-2xl text-primary transition-colors duration-500 group-hover:text-white">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground transition-colors duration-500 group-hover:text-white/70">
                  {item.description}
                </p>
              </StaggerItem>
            )
          })}
        </Stagger>
      </div>
    </section>
  )
}

/** Only rendered when the owner has added real testimonials in Settings — none are ever invented. */
export function Testimonials({ texts, items }: { texts: Texts; items: PageContent["testimonials"] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="testimonials-heading" className="py-24 md:py-32">
      <div className="container-page">
        <SectionHeading
          id="testimonials-heading"
          eyebrow={texts.testimonials_label}
          title={texts.testimonials_title}
          align="center"
          className="mb-16"
        />
        <Stagger as="ul" className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((t) => (
            <StaggerItem as="li" key={t.name + t.quote.slice(0, 20)}>
              <figure className="flex h-full flex-col rounded-lg border border-border/70 bg-card p-8">
                <span aria-hidden className="font-display text-6xl leading-none text-gold">
                  &ldquo;
                </span>
                <blockquote className="-mt-4 flex-1 font-display text-xl leading-relaxed text-primary">{t.quote}</blockquote>
                <figcaption className="mt-6 border-t border-border/70 pt-5">
                  <span className="block font-medium text-foreground">{t.name}</span>
                  {t.location ? <span className="text-sm text-muted-foreground">{t.location}</span> : null}
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

/**
 * Common questions from Admin → Settings → Questions; hidden while the list is empty. Native <details>, so the
 * answers open without JavaScript and stay in the page, where search engines and AI answers can read them.
 */
export function Questions({ texts, items }: { texts: Texts; items: PageContent["classic"]["faqs"] }) {
  if (!items.length) return null
  return (
    <section aria-labelledby="faq-heading" className="border-t border-border/70 py-24 md:py-32">
      <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <SectionHeading id="faq-heading" eyebrow={texts.faq_label} title={texts.faq_title} className="self-start lg:sticky lg:top-28" />
        <Reveal className="divide-y divide-border border-y border-border">
          {items.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-6 font-display text-xl text-primary transition-colors hover:text-gold-ink focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none md:text-2xl [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus aria-hidden className="size-5 shrink-0 text-gold-ink transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-[62ch] pb-7 leading-relaxed whitespace-pre-line text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export function ContactBand({
  texts,
  whatsappHref,
  phoneHref,
  phone,
}: {
  texts: Texts
  whatsappHref: string | null
  phoneHref: string | null
  phone: string | null
}) {
  return (
    <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-primary py-24 text-white md:py-28">
      <div aria-hidden className="absolute -top-32 -right-32 size-96 rounded-full border border-gold/20" />
      <div aria-hidden className="absolute -bottom-40 -left-24 size-[28rem] rounded-full border border-gold/10" />
      <Reveal className="relative container-page flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-5">
          <p className="eyebrow flex items-center gap-3 text-gold">
            <span aria-hidden className="hairline w-8" />
            {texts.cta_label}
          </p>
          <h2 id="cta-heading" className="text-title text-white">
            {texts.cta_title}
          </h2>
          {texts.cta_text ? <p className="text-lg text-white/70">{texts.cta_text}</p> : null}
        </div>
        <div className="flex flex-wrap gap-3">
          {whatsappHref ? (
            <Button asChild variant="whatsapp" size="xl">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="size-5" />
                WhatsApp us
              </a>
            </Button>
          ) : null}
          {phoneHref ? (
            <Button asChild variant="light" size="xl">
              <a href={phoneHref}>
                <Phone aria-hidden />
                {phone ?? "Call us"}
              </a>
            </Button>
          ) : null}
          <Button asChild variant="gold" size="xl">
            <Link href="/contact">Send an enquiry</Link>
          </Button>
        </div>
      </Reveal>
    </section>
  )
}
