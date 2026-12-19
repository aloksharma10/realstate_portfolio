// Public (browser-safe) Supabase settings. The anon key is designed to be public: RLS protects the data.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

/** Public URL of an object in the property-images bucket. */
export function storageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return `${SUPABASE_URL}/storage/v1/object/public/property-images/${path}`
}

const IS_LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(SUPABASE_URL)

/**
 * Signed upload URL as the browser should use it. Local Supabase only listens on this machine, so return a
 * same-site path that next.config forwards to it; that works from a phone or through a dev tunnel too.
 */
export function browserUploadUrl(signedUrl: string): string {
  if (!IS_LOCAL) return signedUrl
  const url = new URL(signedUrl)
  return url.pathname + url.search
}
