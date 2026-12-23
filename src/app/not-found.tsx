import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LAYOUT } from "@/lib/site"

export default function NotFound() {
  return (
    <main data-layout={LAYOUT} className="grid min-h-dvh place-items-center bg-primary px-6 text-center text-white">
      <div className="max-w-lg">
        <p className="eyebrow justify-center text-gold">Error 404</p>
        <h1 className="mt-5 text-title">This page could not be found</h1>
        <p className="mt-4 text-white/70">
          The property may have been sold, rented or removed from our listings. Have a look at what is available now.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button asChild variant="gold" size="lg">
            <Link href="/properties">Browse properties</Link>
          </Button>
          <Button asChild variant="light" size="lg">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
