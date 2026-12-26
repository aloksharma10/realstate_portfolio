import Link from "next/link"
import { cn } from "cn"
import { ChevronLeft, ChevronRight } from "lucide-react"

/** Server-rendered numbered pagination — plain links, so it works without JavaScript and is crawlable. */
export function Pagination({
  page: current,
  totalPages,
  hrefFor: href,
  className,
}: {
  page: number
  totalPages: number
  hrefFor: (page: number) => string
  className?: string
}) {
  if (totalPages <= 1) return null
  const pages = pageWindow(current, totalPages)

  const base =
    "grid h-10 min-w-10 place-items-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"

  return (
    <nav aria-label="Pagination" className={cn("mt-16 flex items-center justify-center gap-1.5", className)}>
      {current > 1 ? (
        <Link href={href(current - 1)} className={cn(base, "border-border hover:border-primary hover:text-primary")} aria-label="Previous page">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      ) : null}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === current ? "page" : undefined}
            className={cn(
              base,
              p === current
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:border-primary hover:text-primary"
            )}
          >
            {p}
          </Link>
        )
      )}
      {current < totalPages ? (
        <Link href={href(current + 1)} className={cn(base, "border-border hover:border-primary hover:text-primary")} aria-label="Next page">
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </nav>
  )
}

function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | "…")[] = []
  for (const p of sorted) {
    const prev = out[out.length - 1]
    if (typeof prev === "number" && p - prev > 1) out.push("…")
    out.push(p)
  }
  return out
}
