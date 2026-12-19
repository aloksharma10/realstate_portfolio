import Image from "next/image"
import Link from "next/link"
import { Logo } from "@/components/shared/logo"
import { getSiteSettings } from "@/lib/data/settings"
import { storageUrl } from "@/lib/supabase/env"

/** Split sign-in layout (lorrigo-v2 DESIGN.md §7): property photo on the left, form on the right. */
export async function AuthShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const s = await getSiteSettings()
  const photo = storageUrl(s.hero_image_path) ?? "/images/login-demo.jpg"

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-deep lg:block">
        <Image src={photo} alt="" fill sizes="50vw" className="object-cover opacity-80" preload />
        <div className="absolute inset-0 bg-linear-to-t from-navy-deep via-navy-deep/30 to-transparent" />
        <div className="absolute inset-x-12 bottom-12 text-white">
          <span className="hairline mb-6" aria-hidden />
          <p className="font-display text-4xl leading-tight font-bold">{s.company_name}</p>
          <p className="mt-2 text-sm text-white/70">Website administration</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-10 inline-block rounded-sm focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
            <Logo name={s.company_name} logoPath={s.logo_path} />
          </Link>
          <h1 className="font-display text-4xl text-primary">{title}</h1>
          <p className="mt-2 mb-8 text-sm text-muted-foreground">{description}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
