import Image from "next/image"
import { cn } from "cn"
import { storageUrl } from "@/lib/supabase/env"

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
  const src = storageUrl(logoPath)
  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={180}
        height={48}
        className={cn("h-10 w-auto object-contain", tone === "light" && "brightness-0 invert", className)}
        loading="eager"
      />
    )
  }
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
