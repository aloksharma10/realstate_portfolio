import type { Metadata } from "next"
import { AdminHeader } from "@/components/admin/admin-ui"
import { SettingsForm } from "@/components/admin/settings-form"
import { requireAdmin } from "@/lib/auth"
import { getSiteSettings } from "@/lib/data/settings"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  await requireAdmin()
  const settings = await getSiteSettings()
  return (
    <>
      <AdminHeader title="Settings" description="Company details, contact numbers and the content of your homepage and About page." />
      <SettingsForm settings={settings} />
    </>
  )
}
