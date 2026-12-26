import { cn } from "cn"
import { Reveal } from "@/components/motion/reveal"

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  className,
  action,
  as: Heading = "h2",
  id,
}: {
  eyebrow?: string
  title: string
  description?: string | null
  align?: "left" | "center"
  tone?: "dark" | "light"
  className?: string
  action?: React.ReactNode
  as?: "h1" | "h2"
  /** For the section's aria-labelledby. */
  id?: string
}) {
  return (
    <Reveal
      className={cn(
        "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        align === "center" && "items-center text-center md:flex-col md:items-center",
        className
      )}
    >
      <div className={cn("max-w-2xl space-y-4", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className={cn("eyebrow flex items-center gap-3", align === "center" && "justify-center", tone === "light" && "text-gold")}>
            <span aria-hidden className="hairline w-8" />
            {eyebrow}
          </p>
        ) : null}
        {/* Not through cn(): it takes the custom size utility text-title for a colour and drops it, leaving 16px text. */}
        <Heading id={id} className={tone === "light" ? "text-title text-white" : "text-title text-primary"}>
          {title}
        </Heading>
        {description ? (
          <p className={cn("text-base leading-relaxed md:text-lg", tone === "light" ? "text-white/70" : "text-muted-foreground")}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </Reveal>
  )
}
