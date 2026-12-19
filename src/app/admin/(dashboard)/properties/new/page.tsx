import type { Metadata } from "next"
import { AdminHeader } from "@/components/admin/admin-ui"
import { PropertyForm } from "@/components/admin/property-form"
import { requireAdmin } from "@/lib/auth"

export const metadata: Metadata = { title: "Add property" }

export default async function NewPropertyPage() {
  await requireAdmin()
  return (
    <>
      <AdminHeader
        title="Add property"
        description="Step 1 of 2 — fill in the details. You will add photos next."
        back={{ href: "/admin/properties", label: "All properties" }}
      />
      <PropertyForm mode="create" />
    </>
  )
}
