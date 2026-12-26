import Image from "next/image"
import { cn } from "cn"
import { storageUrl } from "@/lib/supabase/env"
import { FONT_WEIGHT, LOGO_SIZE, type LogoLook } from "@/lib/look"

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
  look,
  className,
}: {
  name: string
  logoPath?: string | null
  tone?: "dark" | "light"
  /** Size and weight of the company name, set in Admin → Settings. Left out, it is the original look. */
  look?: LogoLook
  className?: string
}) {
  if (logoPath) {
    // On dark backgrounds the logo sits on a white tile, exactly as uploaded. Recolouring it white instead
    // turned any photo or logo with a background into a plain white box.
    if (tone === "light")
      return (
        <span className={cn("inline-flex rounded-md bg-white px-2 py-1 shadow-soft", className)}>
          <LogoImage name={name} logoPath={logoPath} />
        </span>
      )
    return <LogoImage name={name} logoPath={logoPath} className={className} />
  }
  const [first, ...rest] = name.split(" ")
  const size = LOGO_SIZE[look?.logo_size ?? "m"]
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden
        className="grid shrink-0 place-items-center border border-gold font-display leading-none text-gold"
        style={{ width: size.box, height: size.box, fontSize: size.letter }}
      >
        {name.charAt(0)}
      </span>
      <span
        className={cn("font-display leading-none tracking-wide", tone === "light" ? "text-white" : "text-primary")}
        style={{ fontSize: size.text, fontWeight: FONT_WEIGHT[look?.logo_weight ?? "bold"] }}
      >
        {first}
        {rest.length ? <span className="italic"> {rest.join(" ")}</span> : null}
      </span>
    </span>
  )
}
