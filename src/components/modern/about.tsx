import Image from "next/image"

import { Reveal } from "@/components/motion/reveal"
import { BrandText } from "@/components/shared/brand-text"
import { JsonLd } from "@/components/shared/json-ld"
import { FALLBACK } from "@/lib/content-defaults"
import { getSiteSettings } from "@/lib/data/settings"
import { agentSchema } from "@/lib/structured-data"
import { storageUrl } from "@/lib/supabase/env"
import { fillCompany } from "@/lib/validations/content"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { ContactPanel, Reasons, Services, Stats, Steps } from "./sections"
import { PageIntro, SectionTitle } from "./ui"

export async function ModernAbout() {
  const s = await getSiteSettings()
  const c = s.page_content
  const m = c.modern
  const about = s.about_description || fillCompany(FALLBACK.modern.about_description, s.company_name)
  const paragraphs = about.split(/\n{2,}/).filter(Boolean)

  return (
    <>
      <JsonLd data={agentSchema(s)} />
      <PageIntro title={m.texts.about_title} crumb="About" />

      <section aria-label="Our story" className="container-page grid gap-10 pt-10 pb-16 md:pb-24 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-5 text-lg leading-relaxed text-foreground/85">
          {paragraphs.map((p) => (
            <p key={p.slice(0, 40)}>
              <BrandText text={p} name={s.company_name} />
            </p>
          ))}
          {c.mission ? (
            <div className="rounded-2xl bg-secondary p-6">
              <h2 className="font-semibold">{m.texts.about_mission_title}</h2>
              <p className="mt-2 whitespace-pre-line">{c.mission}</p>
            </div>
          ) : null}
          {c.stats.length ? (
            <div className="pt-3">
              <Stats items={c.stats} />
            </div>
          ) : null}
        </div>
        <div className="relative aspect-[4/3] self-start overflow-hidden rounded-3xl bg-muted">
          <Image
            src={storageUrl(s.about_image_path) ?? "/images/modern/about.jpg"}
            alt=""
            fill
            preload
            sizes="(min-width: 1024px) 46vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      <Reasons id="values-heading" title={m.texts.about_values_title} items={c.values} />

      {c.team.length ? (
        <section aria-labelledby="team-heading" className="container-page py-16 md:py-24">
          <SectionTitle id="team-heading" title={m.texts.about_team_title} />
          <Reveal>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {c.team.map((m) => (
                <li key={m.name} className="rounded-2xl border p-6">
                  <h3 className="text-lg font-semibold">{m.name}</h3>
                  <p className="text-sm text-primary">{m.role}</p>
                  {m.bio ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{m.bio}</p> : null}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      ) : null}

      <Reasons id="why-heading" title={m.texts.why_title} items={c.values.length ? [] : c.why_choose_us} />
      {c.values.length || c.why_choose_us.length ? null : (
        <Reasons id="listing-facts-heading" title={m.texts.about_facts_title} items={m.facts} />
      )}
      <Steps c={m} />
      <Services c={m} />
      <ContactPanel
        c={m}
        whatsappHref={whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I'd like to talk about a property.`)}
        phoneHref={telUrl(s.phone)}
        phone={s.phone}
      />
    </>
  )
}
