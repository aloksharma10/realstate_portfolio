import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { cn } from "cn"

type Crumb = { name: string; href?: string }

/** Header band for inner pages; leaves room for the fixed site header. */
export function PageHeader({
  eyebrow,
  title,
  description,
  crumbs,
  className,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: string | null
  crumbs?: Crumb[]
  className?: string
}) {
  return (
    <section className={cn("relative overflow-hidden bg-primary pt-[calc(var(--header-height)+3.5rem)] pb-14 text-white md:pb-20", className)}>
      <div aria-hidden className="absolute -top-24 -right-24 size-80 rounded-full border border-gold/15" />
      <div className="relative container-page">
        {crumbs?.length ? <Breadcrumbs crumbs={crumbs} tone="light" /> : null}
        {eyebrow ? (
          <p className="animate-rise eyebrow mt-6 flex items-center gap-3 text-gold">
            <span aria-hidden className="hairline w-8" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="animate-rise mt-4 max-w-3xl text-title text-white" style={{ animationDelay: "100ms" }}>
          {title}
        </h1>
        {description ? (
          <p className="animate-rise mt-4 max-w-2xl text-lg text-white/70" style={{ animationDelay: "200ms" }}>
            {description}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export function Breadcrumbs({ crumbs, tone = "dark" }: { crumbs: Crumb[]; tone?: "dark" | "light" }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className={cn("flex flex-wrap items-center gap-1.5 text-xs tracking-wide", tone === "light" ? "text-white/60" : "text-muted-foreground")}>
        {crumbs.map((c, i) => (
          <li key={c.name} className="flex items-center gap-1.5">
            {i > 0 ? <ChevronRight className="size-3 opacity-60" aria-hidden /> : null}
            {c.href ? (
              <Link href={c.href} className={cn("transition-colors", tone === "light" ? "hover:text-white" : "hover:text-primary")}>
                {c.name}
              </Link>
            ) : (
              <span aria-current="page" className={tone === "light" ? "text-white/85" : "text-foreground"}>
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
