import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ModernAbout } from "@/components/modern/about"
import { JsonLd } from "@/components/shared/json-ld"
import { CountUp } from "@/components/motion/count-up"
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal"
import { PageHeader } from "@/components/website/page-header"
import { SectionHeading } from "@/components/website/section-heading"
import { ContactBand, FEATURE_ICONS, WhyChooseUs } from "@/components/website/home-sections"
import { getSiteSettings } from "@/lib/data/settings"
import { metaDescription, pageMetadata } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"
import { agentSchema } from "@/lib/structured-data"
import { storageUrl } from "@/lib/supabase/env"
import { BrandText } from "@/components/shared/brand-text"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"

export async function generateMetadata() {
  const s = await getSiteSettings()
  return pageMetadata({
    title: "About Us",
    description: metaDescription(s.about_description, `Learn about ${s.company_name}, our approach and our team.`),
    path: "/about",
  })
}

export default async function AboutPage() {
  if (IS_MODERN) return <ModernAbout />

  const s = await getSiteSettings()
  const c = s.page_content
  const { texts } = c.classic
  const paragraphs = (s.about_description ?? "").split(/\n{2,}/).filter(Boolean)

  return (
    <>
      <JsonLd data={agentSchema(s)} />
      <PageHeader
        eyebrow={texts.about_label}
        title={<BrandText text={texts.about_title} name={s.company_name} />}
        crumbs={[{ name: "Home", href: "/" }, { name: "About Us" }]}
      />

      <section className="py-24 md:py-28">
        <div className="container-page grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <Reveal className="space-y-6">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden className="hairline w-8" />
              {texts.about_story_label}
            </p>
            <h2 className="text-title text-primary">{texts.about_story_title}</h2>
            <div className="space-y-4 text-lg leading-relaxed text-muted-foreground">
              {paragraphs.length ? paragraphs.map((p) => (
                <p key={p.slice(0, 40)}>
                  <BrandText text={p} name={s.company_name} />
                </p>
              )) : <p>Details coming soon.</p>}
            </div>
            <Button asChild size="lg" className="mt-2">
              <Link href="/properties">
                Browse our portfolio <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Reveal>
          <Reveal className="relative aspect-[4/5] overflow-hidden lg:aspect-auto">
            <Image
              src={storageUrl(s.about_image_path) ?? "/images/about-demo.jpg"}
              alt={`${s.company_name} — from our portfolio`}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </Reveal>
        </div>

        {c.stats.length ? (
          <div className="container-page mt-20">
            <Stagger as="ul" className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
              {c.stats.map((stat) => (
                <StaggerItem as="li" key={stat.label} className="bg-background p-8 text-center">
                  <CountUp value={stat.value} className="block font-display text-5xl text-primary" />
                  <span className="mt-2 block text-sm text-muted-foreground">{stat.label}</span>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        ) : null}
      </section>

      {c.mission || c.values.length ? (
        <section className="bg-primary py-24 text-white md:py-28">
          <div className="container-page">
            {c.mission ? (
              <Reveal className="mx-auto max-w-3xl text-center">
                <p className="eyebrow justify-center text-gold">{texts.about_mission_title}</p>
                <p className="mt-6 font-display text-3xl leading-snug md:text-4xl"><BrandText text={c.mission} name={s.company_name} /></p>
              </Reveal>
            ) : null}
            {c.values.length ? (
              <Stagger as="ul" className="mt-16 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
                {c.values.map((v, i) => {
                  const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length]
                  return (
                    <StaggerItem as="li" key={v.title} className="bg-primary p-8">
                      <Icon className="size-6 text-gold" aria-hidden />
                      <h3 className="mt-5 font-display text-2xl">{v.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-white/70">{v.description}</p>
                    </StaggerItem>
                  )
                })}
              </Stagger>
            ) : null}
          </div>
        </section>
      ) : null}

      {c.team.length ? (
        <section className="py-24 md:py-28">
          <div className="container-page">
            <SectionHeading eyebrow={texts.about_team_label} title={texts.about_team_title} align="center" className="mb-14" />
            <Stagger as="ul" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {c.team.map((m) => (
                <StaggerItem as="li" key={m.name} className="rounded-lg border border-border bg-card p-8">
                  <span aria-hidden className="grid size-14 place-items-center rounded-md border border-gold/50 font-display text-2xl text-gold-ink">
                    {m.name.charAt(0)}
                  </span>
                  <h3 className="mt-5 font-display text-2xl text-primary">{m.name}</h3>
                  <p className="text-sm font-medium text-gold-ink">{m.role}</p>
                  {m.bio ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{m.bio}</p> : null}
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      ) : null}

      <WhyChooseUs texts={texts} items={c.why_choose_us} />
      <ContactBand
        texts={texts}
        whatsappHref={whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I'd like to talk about a property.`)}
        phoneHref={telUrl(s.phone)}
        phone={s.phone}
      />
    </>
  )
}
