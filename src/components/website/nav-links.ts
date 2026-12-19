export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/properties", label: "Properties" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const

/** `pathname` is null in the prerendered fallback header, before the real path streams in. */
export function isActive(pathname: string | null, href: string): boolean {
  if (pathname === null) return false
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}
