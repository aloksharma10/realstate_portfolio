import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { GuideArticle } from "@/components/modern/guides"
import { getSiteSettings } from "@/lib/data/settings"
import { pageMetadata } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"
import { guidePath } from "@/lib/validations/content"

/** The guides are written in Admin → Settings. None on the classic layout, or while the owner has them switched off. */
async function getGuides() {
  const c = (await getSiteSettings()).page_content.modern
  return { c, guides: IS_MODERN && c.show.guides ? c.guides : [] }
}

async function findGuide(params: PageProps<"/guides/[slug]">["params"]) {
  const [{ slug }, { c, guides }] = await Promise.all([params, getGuides()])
  return { c, guide: guides.find((g) => g.slug === slug) }
}

/** Guides that exist at build time are prerendered; later ones render on the first visit and are then cached. */
export async function generateStaticParams() {
  const { guides } = await getGuides()
  // Next requires at least one entry; the placeholder renders a 404.
  return guides.length ? guides.map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }]
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { guide } = await findGuide(params)
  if (!guide) return { title: "Guide not found", robots: { index: false } }
  return pageMetadata({ title: guide.title, description: guide.summary, path: guidePath(guide.slug) })
}

/** `params` is read inside Suspense so Next can show the page frame at once when a guide link is clicked. */
export default function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Article params={params} />
    </Suspense>
  )
}

async function Article({ params }: Pick<PageProps<"/guides/[slug]">, "params">) {
  const { c, guide } = await findGuide(params)
  if (!guide) notFound()
  return <GuideArticle c={c} guide={guide} />
}
