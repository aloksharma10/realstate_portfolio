import Image from "next/image"
import { cn } from "cn"
import { Building2 } from "lucide-react"
import { storageUrl } from "@/lib/supabase/env"
import type { PropertyImage } from "@/types"

type Props = {
  image: PropertyImage | null | undefined
  fallbackAlt: string
  sizes: string
  className?: string
  /** Above-the-fold image (LCP): preload instead of lazy-loading. */
  preload?: boolean
}

/** A property photo filling its (relative, sized) parent, with the blur placeholder captured at upload. */
export function PropertyPhoto({ image, fallbackAlt, sizes, className, preload }: Props) {
  const src = storageUrl(image?.storage_path)
  if (!src) {
    return (
      <div
        className={cn("absolute inset-0 grid place-items-center bg-gradient-to-br from-secondary to-muted", className)}
        role="img"
        aria-label={`${fallbackAlt} — photo coming soon`}
      >
        <Building2 className="size-10 text-primary/20" aria-hidden />
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={image?.alt_text || fallbackAlt}
      fill
      sizes={sizes}
      className={cn("object-cover", className)}
      placeholder={image?.blur_data_url ? (image.blur_data_url as `data:image/${string}`) : "empty"}
      {...(preload ? { preload: true, fetchPriority: "high" as const } : { loading: "lazy" as const })}
    />
  )
}
