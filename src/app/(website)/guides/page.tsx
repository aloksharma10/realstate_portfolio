import { notFound } from "next/navigation"

import { GuidesIndex } from "@/components/modern/guides"
import { getSiteSettings } from "@/lib/data/settings"
import { metaDescription, pageMetadata } from "@/lib/seo"
import { IS_MODERN } from "@/lib/site"

export async function generateMetadata() {
  const { texts } = (await getSiteSettings()).page_content.modern
  return pageMetadata({ title: texts.guides_title, description: metaDescription(texts.guides_text, texts.guides_title), path: "/guides" })
}

/** Part of the modern layout only (SITES in src/lib/site.ts), and only while the owner has guides switched on. */
export default async function GuidesPage() {
  const c = (await getSiteSettings()).page_content.modern
  if (!IS_MODERN || !c.show.guides || !c.guides.length) notFound()
  return <GuidesIndex c={c} />
}
