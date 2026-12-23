import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, ChevronDown, Phone } from "lucide-react"

import { Reveal } from "@/components/motion/reveal"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { Button } from "@/components/ui/button"
import { EnquiryForm } from "@/components/website/enquiry-form"
import { storageUrl } from "@/lib/supabase/env"
import { guidePath, type Guide, type ModernContent } from "@/lib/validations/content"
import type { PageContent } from "@/lib/validations/settings"
import { EmiCalculator } from "./emi-calculator"
import { SectionTitle } from "./ui"

const H2 = "text-3xl leading-tight font-bold tracking-[-0.025em] md:text-4xl"

/*
 * Every section takes the site's content (Admin → Settings) and renders nothing when the owner has switched it off
 * or emptied its list.
 */
type Content = { c: ModernContent }
type Channels = { whatsappHref: string | null; phoneHref: string | null; phone: string | null }

/** Heading on the left, a plain checked list on the right. Hidden when there is nothing to list. */
export function Reasons({ title, items, id }: { title: string; items: PageContent["why_choose_us"]; id: string }) {
  if (!items.length) return null
  return (
    <section aria-labelledby={id} className="bg-secondary py-16 md:py-24">
      <Reveal className="container-page grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <h2 id={id} className={`max-w-sm ${H2}`}>
          {title}
        </h2>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {items.map((item, i) => (
            <li key={i} className="flex gap-3.5">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </span>
              <div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  )
}

export function Stats({ items }: { items: PageContent["stats"] }) {
  if (!items.length) return null
  return (
    <ul className="flex flex-wrap gap-x-12 gap-y-6">
      {items.map((s, i) => (
        <li key={i}>
          <span className="block text-4xl font-bold tracking-tight text-primary">{s.value}</span>
          <span className="mt-1 block text-sm text-muted-foreground">{s.label}</span>
        </li>
      ))}
    </ul>
  )
}

/** The steps in order, on a dark band that breaks up the page. */
export function Steps({ c }: Content) {
  if (!c.show.steps || !c.steps.length) return null
  return (
    <section aria-labelledby="steps-heading" className="bg-navy-deep py-16 text-white md:py-24">
      <Reveal className="container-page">
        <h2 id="steps-heading" className={H2}>
          {c.texts.steps_title}
        </h2>
        <ol className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-4">
          {c.steps.map((s, i) => (
            <li key={i} className="flex gap-5 border-t border-white/25 pt-5 sm:block">
              <span aria-hidden className="w-8 shrink-0 text-5xl leading-none font-bold tracking-tight text-gold">
                {i + 1}
              </span>
              <div className="sm:mt-5">
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-white/75">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  )
}

export function Services({ c }: Content) {
  if (!c.show.services || !c.services.length) return null
  return (
    <section aria-labelledby="services-heading" className="container-page py-16 md:py-24">
      <SectionTitle id="services-heading" title={c.texts.services_title} />
      <Reveal>
        <ul className="grid gap-10 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] md:gap-x-0 md:gap-y-12">
          {c.services.map((s, i) => (
            <li key={i} className="flex flex-col md:border-l md:px-8 md:first:border-l-0 md:first:pl-0">
              <h3 className="text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.text}</p>
              <CheckList items={s.points} className="mt-5 mb-6 text-[0.95rem]" />
              <TextLink href={s.href} className="mt-auto">
                {s.label}
              </TextLink>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  )
}

export function LoanSection({ c }: Content) {
  if (!c.show.loan) return null
  return (
    <section id="emi-calculator" aria-labelledby="emi-heading" className="scroll-mt-(--header-height) bg-secondary py-16 md:py-24">
      <div className="container-page">
        <SectionTitle
          id="emi-heading"
          title={c.texts.loan_title}
          description={c.texts.loan_text}
        />
        <EmiCalculator start={c.loan} note={c.texts.loan_note} />
      </div>
    </section>
  )
}

/** One guide with a photo, the rest as a list. */
export function GuidesSection({ c, photo }: Content & { photo: string | null }) {
  const [first, ...rest] = c.guides
  if (!c.show.guides || !first) return null
  return (
    <section aria-labelledby="guides-heading" className="container-page py-16 md:py-24">
      <SectionTitle
        id="guides-heading"
        title={c.texts.guides_title}
        description={c.texts.guides_text}
        action={
          <Button asChild variant="outline" size="lg" className="rounded-full">
            <Link href="/guides">
              All guides <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
      <Reveal className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <article className="group relative">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-muted">
            <Image
              src={storageUrl(photo) ?? "/images/modern/guides.jpg"}
              alt=""
              fill
              sizes="(min-width: 1024px) 46vw, 100vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
            />
          </div>
          <h3 className="mt-5 text-2xl leading-snug font-bold tracking-tight">
            <Link href={guidePath(first.slug)} className={COVER_LINK}>
              {first.title}
            </Link>
          </h3>
          <p className="mt-2 max-w-xl text-muted-foreground">{first.summary}</p>
        </article>
        {rest.length ? <GuideList guides={rest.slice(0, 5)} /> : null}
      </Reveal>
    </section>
  )
}

const COVER_LINK =
  "rounded-sm group-hover:text-primary after:absolute after:inset-0 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"

export function GuideList({ guides, headingLevel: Heading = "h3" }: { guides: Guide[]; headingLevel?: "h2" | "h3" }) {
  return (
    <ul className="flex h-full flex-col divide-y border-y">
      {guides.map((g) => (
        <li key={g.slug} className="group relative flex flex-1 items-center gap-6 py-5">
          <div className="min-w-0 flex-1">
            <Heading className="text-lg leading-snug font-semibold">
              <Link href={guidePath(g.slug)} className={COVER_LINK}>
                {g.title}
              </Link>
            </Heading>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{g.summary}</p>
          </div>
          <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
        </li>
      ))}
    </ul>
  )
}

/** Native <details>, so it opens without JavaScript and browser search can find the answers. */
export function Faq({ c, contactLink = true }: Content & { contactLink?: boolean }) {
  if (!c.show.faq || !c.faqs.length) return null
  return (
    <section aria-labelledby="faq-heading" className="border-t py-16 md:py-24">
      <div className="container-page grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <h2 id="faq-heading" className={H2}>
            {c.texts.faq_title}
          </h2>
          {contactLink ? (
            <p className="mt-3 text-muted-foreground">
              Something else on your mind?{" "}
              <Link href="/contact" className="font-medium text-primary underline underline-offset-4 hover:no-underline">
                Ask us
              </Link>
            </p>
          ) : null}
        </div>
        <div className="divide-y border-y">
          {c.faqs.map((f, i) => (
            <details key={i} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 font-semibold hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-[62ch] pb-6 leading-relaxed whitespace-pre-line text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Closing block of the home page: what to tell us on the left, the enquiry form on the right. */
export function EnquiryPanel({ c, whatsappHref, phoneHref, phone }: Content & Channels) {
  if (!c.show.enquiry) return null
  return (
    <section aria-labelledby="cta-heading" className="container-page pb-16 md:pb-24">
      <div className="grid gap-10 rounded-3xl bg-navy-deep p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:p-14">
        <div>
          <h2 id="cta-heading" className={H2}>
            {c.texts.enquiry_title}
          </h2>
          <p className="mt-3 max-w-md text-white/75">{c.texts.enquiry_text}</p>
          <CheckList items={c.tell_us} className="mt-7 [&_svg]:text-gold" />
          <ContactButtons whatsappHref={whatsappHref} phoneHref={phoneHref} phone={phone} className="mt-9" />
        </div>
        <div className="rounded-2xl bg-card p-5 text-foreground sm:p-7">
          <EnquiryForm whatsappHref={whatsappHref} />
        </div>
      </div>
    </section>
  )
}

/** Shorter closing block for the inner pages. */
export function ContactPanel({ c, whatsappHref, phoneHref, phone }: Content & Channels) {
  return (
    <section aria-labelledby="cta-heading" className="container-page py-16 md:py-24">
      <Reveal className="flex flex-col gap-8 rounded-3xl bg-navy-deep px-6 py-12 text-white sm:px-12 lg:flex-row lg:items-center lg:justify-between lg:py-16">
        <div className="max-w-xl">
          <h2 id="cta-heading" className={H2}>
            {c.texts.cta_title}
          </h2>
          <p className="mt-3 text-white/75">{c.texts.cta_text}</p>
        </div>
        <ContactButtons whatsappHref={whatsappHref} phoneHref={phoneHref} phone={phone}>
          <Button asChild variant={whatsappHref ? "light" : "gold"} size="xl" className="rounded-full">
            <Link href="/contact">Send an enquiry</Link>
          </Button>
        </ContactButtons>
      </Reveal>
    </section>
  )
}

function ContactButtons({ whatsappHref, phoneHref, phone, className = "", children }: Channels & { className?: string; children?: React.ReactNode }) {
  if (!whatsappHref && !phoneHref && !children) return null
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {whatsappHref ? (
        <Button asChild variant="gold" size="xl" className="rounded-full">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className="size-5" />
            WhatsApp us
          </a>
        </Button>
      ) : null}
      {phoneHref ? (
        <Button asChild variant="light" size="xl" className="rounded-full">
          <a href={phoneHref}>
            <Phone aria-hidden />
            {phone}
          </a>
        </Button>
      ) : null}
      {children}
    </div>
  )
}

export function CheckList({ items, className = "" }: { items: string[]; className?: string }) {
  if (!items.length) return null
  return (
    <ul className={`grid gap-2.5 ${className}`}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <Check className="mt-1 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  )
}

function TextLink({ href, className = "", children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`group/link inline-flex items-center gap-1.5 self-start rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none ${className}`}
    >
      {children}
      <ArrowRight aria-hidden className="size-4 transition-transform group-hover/link:translate-x-0.5" />
    </Link>
  )
}
