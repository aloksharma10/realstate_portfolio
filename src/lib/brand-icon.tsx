import "server-only"

import { ImageResponse } from "next/og"
import { cacheLife, cacheTag } from "next/cache"
import { getSiteSettings } from "@/lib/data/settings"
import { IS_MODERN } from "@/lib/site"
import { storageUrl } from "@/lib/supabase/env"

/**
 * The favicon uploaded in Admin → Settings, as a data URL, or null for none. Read here rather than by ImageResponse
 * itself, so a missing or unreadable file falls back to the monogram instead of breaking the icon. Cached with the
 * settings, so a new upload shows up straight away.
 */
async function faviconData(): Promise<{ letter: string; src: string | null }> {
  "use cache"
  cacheLife("content")
  cacheTag("settings")
  const s = await getSiteSettings()
  const letter = s.company_name.trim().charAt(0).toUpperCase()
  const url = storageUrl(s.page_content.photos.favicon)
  if (!url) return { letter, src: null }
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const type = res.headers.get("content-type") ?? ""
    // ImageResponse reads a WebP's size but draws nothing, which would publish a blank icon. Uploads are PNG.
    if (!/^image\/(png|jpeg)$/.test(type)) throw new Error(`cannot draw ${type || "an unknown type"}`)
    return { letter, src: `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}` }
  } catch (e) {
    console.error("[icon] the uploaded favicon could not be read, using the monogram", url, e)
    return { letter, src: null }
  }
}

/**
 * Square PNG site icon: the uploaded favicon, fitted whole, or else the company's first letter in the site's colours
 * (the same monogram the header shows when there is no logo). Apple draws transparent corners black, so its
 * home-screen icon gets a white background.
 */
export async function brandIcon(size: number, { apple = false } = {}) {
  const { letter, src } = await faviconData()
  const [background, color] = IS_MODERN ? ["#0b7a4b", "#ffffff"] : ["#172b4d", "#c6a15b"]
  return new ImageResponse(
    src ? (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: apple ? "#ffffff" : "transparent",
          padding: apple ? size * 0.08 : 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws plain <img> only */}
        <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
    ) : (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background,
          color,
          borderRadius: apple ? 0 : size * 0.2,
          fontSize: size * 0.66,
          // The bundled font has one weight; a stroke in the same colour makes the letter read at 16px.
          WebkitTextStroke: `${size * 0.025}px ${color}`,
        }}
      >
        {letter}
      </div>
    ),
    {
      width: size,
      height: size,
      // ImageResponse marks icons immutable for a year by default; a new upload must reach returning visitors.
      headers: { "Cache-Control": "public, max-age=3600, must-revalidate" },
    }
  )
}
