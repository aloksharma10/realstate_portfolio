import type { Metadata } from "next"
import { AdminHeader, SitePicker } from "@/components/admin/admin-ui"
import { ArrangeList } from "@/components/admin/arrange-list"
import { getAllSiteSettings, getArrangeList } from "@/lib/data/admin"
import { SITE, SITES } from "@/lib/site"
import { siteKeySchema } from "@/lib/validations/settings"

export const metadata: Metadata = { title: "Arrange order" }

export default async function ArrangePage({ searchParams }: PageProps<"/admin/properties/arrange">) {
  const parsed = siteKeySchema.safeParse((await searchParams).site)
  const site = parsed.success ? parsed.data : SITE
  const [items, all] = await Promise.all([getArrangeList(site), getAllSiteSettings()])

  return (
    <>
      <AdminHeader
        title="Arrange order"
        description="Choose the order your listings appear in on the Properties page and in the homepage's featured section."
        back={{ href: "/admin/properties", label: "All properties" }}
      />
      <SitePicker path="/admin/properties/arrange" current={site} settings={all}>
        Each website keeps its own order. New listings appear at the top until you arrange them.
        {site === SITE ? "" : " Changes reach that website within about 5 minutes."}
      </SitePicker>
      <ArrangeList key={site} site={site} siteName={all[site]?.company_name || SITES[site].name} items={items} />
    </>
  )
}
