import { JsonLd } from "@/components/shared/json-ld"
import { Breadcrumbs } from "@/components/website/page-header"
import { getSiteSettings } from "@/lib/data/settings"
import { breadcrumbSchema } from "@/lib/structured-data"
import { guidePath, type Guide, type ModernContent } from "@/lib/validations/content"
import { telUrl, whatsappUrl } from "@/lib/whatsapp"
import { EmiCalculator } from "./emi-calculator"
import { CheckList, ContactPanel, GuideList } from "./sections"
import { PageIntro } from "./ui"

export function GuidesIndex({ c }: { c: ModernContent }) {
  return (
    <>
      <PageIntro title={c.texts.guides_title} description={c.texts.guides_text} crumb="Guides" />
      <div className="container-page grid gap-14 pt-10 md:pt-12">
        <GuideList guides={c.guides} headingLevel="h2" />
        {c.show.loan ? (
          <section aria-labelledby="emi-heading">
            <h2 id="emi-heading" className="mb-6 text-2xl font-bold tracking-tight">
              {c.texts.loan_title}
            </h2>
            <EmiCalculator start={c.loan} note={c.texts.loan_note} />
          </section>
        ) : null}
      </div>
      <Closing />
    </>
  )
}

export function GuideArticle({ c, guide }: { c: ModernContent; guide: Guide }) {
  const others = c.guides.filter((g) => g.slug !== guide.slug)
  const id = (i: number) => `section-${i + 1}`
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
          { name: guide.title, path: guidePath(guide.slug) },
        ])}
      />
      <article className="container-page pt-8 md:pt-10">
        <Breadcrumbs crumbs={[{ name: "Home", href: "/" }, { name: "Guides", href: "/guides" }, { name: guide.title }]} />
        <header className="mt-4 max-w-3xl">
          <h1 className="text-4xl leading-[1.08] font-bold tracking-[-0.03em] md:text-5xl">{guide.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground md:text-xl">{guide.intro}</p>
        </header>

        <div className="mt-10 grid gap-10 border-t pt-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-20">
          <div className="max-w-[68ch] space-y-12">
            {guide.sections.map((s, i) => (
              <section key={i} aria-labelledby={id(i)}>
                <h2 id={id(i)} className="scroll-mt-28 text-2xl leading-snug font-bold tracking-tight">
                  {s.heading}
                </h2>
                {s.text ? <p className="mt-3 text-lg leading-relaxed whitespace-pre-line text-foreground/85">{s.text}</p> : null}
                <CheckList items={s.points} className="mt-4 text-lg leading-relaxed text-foreground/85 [&_svg]:mt-1.5" />
              </section>
            ))}
            {c.texts.guides_note ? (
              <p className="rounded-2xl bg-secondary p-5 text-sm leading-relaxed text-muted-foreground">{c.texts.guides_note}</p>
            ) : null}
          </div>
          {guide.sections.length > 1 ? (
            <nav aria-label="On this page" className="order-first lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:order-none lg:self-start">
              <h2 className="text-sm font-semibold">On this page</h2>
              <ol className="mt-3 grid gap-2.5 border-l text-[0.95rem]">
                {guide.sections.map((s, i) => (
                  <li key={i}>
                    <a
                      href={`#${id(i)}`}
                      className="-ml-px block border-l border-transparent pl-4 text-muted-foreground hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                    >
                      {s.heading}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
        </div>
      </article>

      {others.length ? (
        <section aria-labelledby="more-guides-heading" className="container-page pt-16 md:pt-24">
          <h2 id="more-guides-heading" className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">
            More guides
          </h2>
          <GuideList guides={others} />
        </section>
      ) : null}
      <Closing />
    </>
  )
}

async function Closing() {
  const s = await getSiteSettings()
  return (
    <ContactPanel
      c={s.page_content.modern}
      whatsappHref={whatsappUrl(s.whatsapp_number, `Hello ${s.company_name}, I'm looking for a property.`)}
      phoneHref={telUrl(s.phone)}
      phone={s.phone}
    />
  )
}
