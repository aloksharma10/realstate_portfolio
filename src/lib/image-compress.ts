"use client"

/**
 * Shrinks phone photos in the browser before upload — no dependency, just <canvas>.
 * A 5 MB 12-megapixel JPEG typically becomes a ~300–500 KB WebP at 2400px, which uploads fast on
 * mobile data and is still sharp on large screens. Also produces the tiny blur placeholder and the
 * real dimensions (so next/image can reserve space without layout shift).
 */
export type PreparedImage = {
  blob: Blob
  contentType: "image/webp" | "image/jpeg" | "image/png"
  width: number
  height: number
  blurDataUrl: string
}

const MAX_EDGE = 2400
const QUALITY = 0.82

/** `png`: a small PNG instead, for the site icon (next/og cannot draw WebP). PNG keeps transparency everywhere. */
export async function prepareImage(file: File, { png = false } = {}): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  try {
    const scale = Math.min(1, (png ? 512 : MAX_EDGE) / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("This browser cannot process images")
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, width, height)

    // Safari < 17 cannot encode WebP and silently returns PNG — fall back to JPEG in that case.
    let contentType: PreparedImage["contentType"] = png ? "image/png" : "image/webp"
    let blob = await toBlob(canvas, contentType, QUALITY)
    if (!png && (!blob || blob.type !== "image/webp")) {
      blob = await toBlob(canvas, "image/jpeg", QUALITY)
      contentType = "image/jpeg"
    }
    if (!blob) throw new Error("Could not process this image")

    const tiny = document.createElement("canvas")
    const tw = 16
    const th = Math.max(1, Math.round((height / width) * tw))
    tiny.width = tw
    tiny.height = th
    tiny.getContext("2d")?.drawImage(bitmap, 0, 0, tw, th)
    const blurDataUrl = tiny.toDataURL("image/jpeg", 0.6)

    return { blob, contentType, width, height, blurDataUrl }
  } finally {
    bitmap.close()
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/** PUT to a Supabase signed upload URL with XHR, because fetch() cannot report upload progress. */
export function uploadWithProgress(signedUrl: string, blob: Blob, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const body = new FormData()
    body.append("cacheControl", "31536000")
    body.append("", blob)

    const xhr = new XMLHttpRequest()
    xhr.open("PUT", signedUrl)
    xhr.setRequestHeader("x-upsert", "false")
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let message = `Upload failed (${xhr.status})`
      try {
        const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string }
        message = parsed.message ?? parsed.error ?? message
      } catch {
        // non-JSON error body
      }
      reject(new Error(message))
    }
    xhr.onerror = () => reject(new Error("Network error — check your connection and retry"))
    xhr.send(body)
  })
}
