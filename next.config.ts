import type { NextConfig } from "next"

const supabaseUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "http://127.0.0.1:54321")
// True only for the local Supabase stack, never for a hosted *.supabase.co project.
const isLocalSupabase = ["127.0.0.1", "localhost"].includes(supabaseUrl.hostname)

// Dev tunnels (VS Code / Cursor port forwarding) send `Origin: localhost:<port>` but put the public tunnel host in
// x-forwarded-host, so Next's Server Actions CSRF check rejects every form. List those origins in
// SERVER_ACTIONS_ALLOWED_ORIGINS — in .env.local only; a real deployment needs none.
const allowedOrigins = (process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Public pages. An admin edit refreshes the site it was made on straight away (updateTag). The other website
    // sharing this database has its own cache, so it re-checks after 5 minutes; visitors never wait for that.
    content: { stale: 300, revalidate: 300, expire: 604_800 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: supabaseUrl.protocol.replace(":", "") as "http" | "https",
        hostname: supabaseUrl.hostname,
        port: supabaseUrl.port,
        pathname: "/storage/v1/object/public/**",
      },
    ],
    qualities: [75, 85],
    // Local Supabase runs on 127.0.0.1, which Next 16 blocks in the image optimiser by default.
    // Enabled only when the Supabase URL itself is local, so a hosted deployment never gets it.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  experimental: { serverActions: { allowedOrigins } },
  async rewrites() {
    // Pages name their icon (app/icon.tsx), but some crawlers and apps still ask for /favicon.ico by habit.
    const favicon = { source: "/favicon.ico", destination: "/icon" }
    // Local Supabase only listens on this machine, so a phone or a dev tunnel can't upload to it directly.
    // Photo uploads go through this site instead (see browserUploadUrl). Hosted Supabase never needs this.
    if (!isLocalSupabase) return [favicon]
    const sign = "/storage/v1/object/upload/sign/:path*"
    return [favicon, { source: sign, destination: `${supabaseUrl.origin}${sign}` }]
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
