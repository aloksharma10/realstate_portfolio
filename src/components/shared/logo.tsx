import Image from "next/image"
import { cn } from "cn"
import { storageUrl } from "@/lib/supabase/env"

/** The logo uploaded in Admin → Settings. */
export function LogoImage({ name, logoPath, className }: { name: string; logoPath: string; className?: string }) {
  return (
    <Image
      src={storageUrl(logoPath) ?? ""}
      alt={name}
      width={180}
      height={48}
      className={cn("h-10 w-auto object-contain", className)}
      loading="eager"
    />
  )
}

/** Uploaded logo if there is one; otherwise a serif wordmark with a gold monogram. */
export function Logo({
  name,
  logoPath,
  tone = "dark",
  className,
}: {
  name: string
  logoPath?: string | null
  tone?: "dark" | "light"
  className?: string
}) {
  if (logoPath) return <LogoImage name={name} logoPath={logoPath} className={cn(tone === "light" && "brightness-0 invert", className)} />
  const [first, ...rest] = name.split(" ")
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="grid size-9 place-items-center border border-gold font-display text-xl leading-none text-gold"
      >
        {name.charAt(0)}
      </span>
      <span
        className={cn(
          "font-display text-[1.35rem] leading-none font-bold tracking-wide",
          tone === "light" ? "text-white" : "text-primary"
        )}
      >
        {first}
        {rest.length ? <span className="italic"> {rest.join(" ")}</span> : null}
      </span>
    </span>
  )
}
