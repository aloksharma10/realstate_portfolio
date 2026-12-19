import Link from "next/link"
import { AdminMobileBar, AdminSidebar } from "@/components/admin/admin-nav"
import { Logo } from "@/components/shared/logo"
import { getSiteSettings } from "@/lib/data/settings"

/*
 * Static shell only — no session read here. Every page below calls requireAdmin() itself (layouts do not
 * re-run on client navigation) and renders inside loading.tsx's Suspense boundary, as Cache Components
 * requires for cookie reads. src/proxy.ts has already bounced signed-out visitors to the login page.
 */
export default async function DashboardLayout({ children }: LayoutProps<"/admin">) {
  const { company_name, logo_path } = await getSiteSettings()
  const brand = (
    <Link href="/admin" className="rounded-sm focus-visible:ring-3 focus-visible:ring-gold/60 focus-visible:outline-none">
      <Logo name={company_name} logoPath={logo_path} tone="light" className="[&_img]:h-8" />
    </Link>
  )

  return (
    <div className="flex min-h-dvh bg-[#f4f3ee]">
      <AdminSidebar brand={brand} />
      <div className="min-w-0 flex-1">
        <AdminMobileBar brand={brand} />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </main>
      </div>
    </div>
  )
}
