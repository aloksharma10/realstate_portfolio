import type { Metadata } from "next"
import { AdminHeader, SitePicker } from "@/components/admin/admin-ui"
import { SettingsForm } from "@/components/admin/settings-form"
import { getAllSiteSettings } from "@/lib/data/admin"
import { EMPTY_SETTINGS } from "@/lib/data/settings"
import { SITE } from "@/lib/site"
import { siteKeySchema } from "@/lib/validations/settings"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const all = await getAllSiteSettings()
  const parsed = siteKeySchema.safeParse((await searchParams).site)
  const site = parsed.success ? parsed.data : SITE

  return (
    <>
      <AdminHeader title="Settings" description="Your company details, and everything written on your website." />

      <SitePicker path="/admin/settings" current={site} settings={all}>
        Your two websites share the same listings and enquiries. The details below belong only to the one selected.
        {site === SITE ? "" : " Changes here reach that website within about 5 minutes."}
      </SitePicker>

      {/* A site that was never saved starts with an empty name, so the stand-in name is never saved by accident. */}
      <SettingsForm key={site} site={site} isThisSite={site === SITE} settings={all[site] ?? EMPTY_SETTINGS} />
    </>
  )
}
