"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function WebsiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page grid min-h-[70dvh] place-items-center pt-(--header-height) text-center">
      <div className="max-w-md">
        <p className="eyebrow justify-center">Something went wrong</p>
        <h1 className="mt-4 text-title text-primary">We couldn&apos;t load this page</h1>
        <p className="mt-4 text-muted-foreground">Please try again in a moment. If the problem continues, contact us directly.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={reset}>
            Try again
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
