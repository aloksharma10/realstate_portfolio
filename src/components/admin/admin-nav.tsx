"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useState } from "react"
import { cn } from "cn"
import { Building2, ExternalLink, Inbox, LayoutDashboard, LogOut, Menu, Settings } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { signOut } from "@/lib/actions/auth"

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/properties", label: "Properties", icon: Building2 },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`)
}

function Links({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-gold/60 focus-visible:outline-none",
                active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"
              )}
            >
              <Icon className={cn("size-4.5", active && "text-gold")} aria-hidden />
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** usePathname needs a Suspense boundary under Cache Components; the fallback is the same list without highlighting. */
function ActiveLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <Links pathname={usePathname()} onNavigate={onNavigate} />
}

function NavBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Admin" className="flex-1 px-3 py-6">
        <Suspense fallback={<Links pathname={null} />}>
          <ActiveLinks onNavigate={onNavigate} />
        </Suspense>
      </nav>
      <div className="space-y-1 border-t border-white/10 px-3 py-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/6 hover:text-white focus-visible:ring-3 focus-visible:ring-gold/60 focus-visible:outline-none"
        >
          <ExternalLink className="size-4.5" aria-hidden />
          View website
        </a>
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/6 hover:text-white focus-visible:ring-3 focus-visible:ring-gold/60 focus-visible:outline-none"
          >
            <LogOut className="size-4.5" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
    </div>
  )
}

export function AdminSidebar({ brand }: { brand: React.ReactNode }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-primary text-white lg:flex">
      <div className="flex h-(--header-height) items-center border-b border-white/10 px-6">{brand}</div>
      <NavBody />
    </aside>
  )
}

export function AdminMobileBar({ brand }: { brand: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-primary px-4 text-white lg:hidden">
      {brand}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white" aria-label="Open menu">
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="flex w-72 flex-col gap-0 border-0 bg-primary p-0 text-white">
          <div className="flex h-14 items-center border-b border-white/10 px-6">
            <SheetTitle className="sr-only">Admin menu</SheetTitle>
            <SheetDescription className="sr-only">Navigate the admin area</SheetDescription>
            {brand}
          </div>
          <NavBody onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  )
}
