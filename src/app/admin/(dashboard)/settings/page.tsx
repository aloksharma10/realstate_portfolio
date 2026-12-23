import type { Metadata } from "next"
import { cn } from "cn"
import { AdminHeader } from "@/components/admin/admin-ui"
import { SettingsForm } from "@/components/admin/settings-form"
import { getAllSiteSettings } from "@/lib/data/admin"
import { EMPTY_SETTINGS } from "@/lib/data/settings"
import { SITE, SITE_KEYS } from "@/lib/site"
import { siteKeySchema } from "@/lib/validations/settings"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const all = await getAllSiteSettings()
  const parsed = siteKeySchema.safeParse((await searchParams).site)
  const site = parsed.success ? parsed.data : SITE

  return (
    <>
      <AdminHeader title="Settings" description="Your company details, and everything written on your website." />

      <nav aria-label="Choose a website" className="mb-6">
        <ul className="flex flex-wrap gap-1">
          {SITE_KEYS.map((key) => (
            <li key={key}>
              {/* A plain link on purpose: a full page load triggers the browser's "unsaved changes" warning. */}
              <a
                href={`/admin/settings?site=${key}`}
                aria-current={key === site ? "page" : undefined}
                className={cn(
                  "block rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                  key === site ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40"
                )}
              >
                {all[key]?.company_name ?? "Second website (not set up yet)"}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-xs text-muted-foreground">
          Your two websites share the same listings and enquiries. The details below belong only to the one selected.
          {site === SITE ? "" : " Changes here reach that website within about 5 minutes."}
        </p>
      </nav>

      {/* A site that was never saved starts with an empty name, so the stand-in name is never saved by accident. */}
      <SettingsForm key={site} site={site} isThisSite={site === SITE} settings={all[site] ?? EMPTY_SETTINGS} />
    </>
  )
}
