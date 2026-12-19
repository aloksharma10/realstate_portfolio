/**
 * Local development seed: creates the admin login and 8 SAMPLE listings (Gurgaon / Delhi NCR) with
 * Unsplash photos, so the site can be previewed before real listings exist.
 *
 *   pnpm seed:demo            (reads .env.local)
 *
 * - Every sample listing has a slug starting with "demo-", is marked "Demo" in the admin, and can be removed
 *   in one click (Admin → Properties → "Remove demo listings"). Re-running replaces them.
 * - Uses SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS. That key must only ever live in .env.local on a
 *   developer machine — never in Vercel, never in a NEXT_PUBLIC_ variable.
 * - Refuses to touch a non-local Supabase unless you pass --remote on purpose.
 * - No testimonials or statistics are seeded: those must come from the real business.
 */
import { randomUUID } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "../src/types/database.ts"

const BUCKET = "property-images"
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local (see `pnpm db:start` output).")
  process.exit(1)
}
const isLocal = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)
if (!isLocal && !process.argv.includes("--remote")) {
  console.error(`Refusing to seed ${url}: it is not a local Supabase. Pass --remote only if you really mean it.`)
  process.exit(1)
}

const db = createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

type Seed = Omit<Database["public"]["Tables"]["properties"]["Insert"], "slug"> & { slug: string; photos: string[] }

const NOTE = "\n\nThis is a sample listing used to demonstrate the website."

const LISTINGS: Seed[] = [
  {
    slug: "demo-4-bhk-villa-dlf-phase-5-gurgaon",
    title: "4 BHK Designer Villa with Private Pool",
    description:
      "A light-filled contemporary villa on a quiet lane in DLF Phase 5. Double-height living room opening onto a private pool deck, Italian marble floors, a modular kitchen with island seating, and four en-suite bedrooms. Minutes from Golf Course Road, Rapid Metro and leading schools." +
      NOTE,
    property_type: "villa",
    listing_type: "sale",
    price: 95_000_000,
    is_negotiable: true,
    bedrooms: 4,
    bathrooms: 5,
    area: 5200,
    area_unit: "sqft",
    furnishing: "semi_furnished",
    city: "Gurgaon",
    locality: "DLF Phase 5",
    status: "available",
    is_featured: true,
    photos: ["1580587771525-78b9dba3b914", "1600573472550-8090b5e0745e", "1600607687939-ce8a6c25118c", "1616594039964-ae9021a400a0", "1600566752355-35792bedcfea"],
  },
  {
    slug: "demo-3-bhk-apartment-golf-course-road-gurgaon",
    title: "3 BHK Apartment with Golf Course Views",
    description:
      "High-floor apartment in a gated tower on Golf Course Road with wide views across the greens. Large living and dining area, a modern kitchen, three bedrooms with built-in wardrobes and a utility room. Clubhouse, pool, gym and 24×7 security." +
      NOTE,
    property_type: "apartment",
    listing_type: "sale",
    price: 28_500_000,
    is_negotiable: false,
    bedrooms: 3,
    bathrooms: 3,
    area: 2150,
    area_unit: "sqft",
    furnishing: "semi_furnished",
    city: "Gurgaon",
    locality: "Sector 54, Golf Course Road",
    status: "available",
    is_featured: true,
    photos: ["1560448204-e02f11c3d0e2", "1484154218962-a197022b5858", "1505693416388-ac5ce068fe85", "1552321554-5fefe8c9ef14"],
  },
  {
    slug: "demo-2-bhk-apartment-sohna-road-gurgaon",
    title: "Bright 2 BHK Apartment for Rent",
    description:
      "Well-kept two-bedroom apartment in a family-friendly society off Sohna Road. Cross-ventilated rooms, a balcony overlooking the central garden, covered parking and power back-up. Close to Vatika Chowk and the upcoming metro." +
      NOTE,
    property_type: "apartment",
    listing_type: "rent",
    price: 38_000,
    is_negotiable: true,
    bedrooms: 2,
    bathrooms: 2,
    area: 1250,
    area_unit: "sqft",
    furnishing: "semi_furnished",
    city: "Gurgaon",
    locality: "Sohna Road",
    status: "available",
    is_featured: true,
    photos: ["1522708323590-d24dbb6b0267", "1493809842364-78817add7ffb", "1552321554-5fefe8c9ef14"],
  },
  {
    slug: "demo-3-bhk-builder-floor-sushant-lok-gurgaon",
    title: "3 BHK Builder Floor near Galleria Market",
    description:
      "Newly constructed independent floor in Sushant Lok with a private entrance, lift and stilt parking. Three bedrooms, a sunny drawing room and a modular kitchen. Walking distance to Galleria Market and Huda City Centre metro." +
      NOTE,
    property_type: "builder_floor",
    listing_type: "sale",
    price: 16_500_000,
    is_negotiable: true,
    bedrooms: 3,
    bathrooms: 3,
    area: 1800,
    area_unit: "sqft",
    furnishing: "unfurnished",
    city: "Gurgaon",
    locality: "Sushant Lok 1",
    status: "available",
    is_featured: false,
    photos: ["1494526585095-c41746248156", "1502672260266-1c1ef2d93688", "1484154218962-a197022b5858"],
  },
  {
    slug: "demo-office-space-cyber-city-gurgaon",
    title: "Furnished Office Space in Cyber City",
    description:
      "Plug-and-play office on a high floor in Cyber City: 40 workstations, two cabins, a conference room, pantry and server room. Building with 100% power back-up, food court and direct access to the Rapid Metro." +
      NOTE,
    property_type: "office",
    listing_type: "rent",
    price: 240_000,
    is_negotiable: true,
    bedrooms: null,
    bathrooms: 2,
    area: 3000,
    area_unit: "sqft",
    furnishing: "fully_furnished",
    city: "Gurgaon",
    locality: "DLF Cyber City",
    status: "available",
    is_featured: true,
    photos: ["1497366216548-37526070297c"],
  },
  {
    slug: "demo-5-bhk-independent-house-greater-kailash-delhi",
    title: "5 BHK Independent House in Greater Kailash",
    description:
      "Elegant corner house on a wide, tree-lined road in GK-II. Five bedrooms over three floors, a landscaped lawn, a separate staff block and parking for four cars. Close to M Block Market and the Kailash Colony metro." +
      NOTE,
    property_type: "independent_house",
    listing_type: "sale",
    price: 140_000_000,
    is_negotiable: false,
    bedrooms: 5,
    bathrooms: 6,
    area: 400,
    area_unit: "sqyd",
    furnishing: "fully_furnished",
    city: "New Delhi",
    locality: "Greater Kailash II",
    status: "sold",
    is_featured: false,
    photos: ["1600585154340-be6161a56a0c", "1600210492486-724fe5c67fb0", "1616594039964-ae9021a400a0"],
  },
  {
    slug: "demo-luxury-villa-golf-course-extension-road-gurgaon",
    title: "Modern Villa with Rooftop Terrace",
    description:
      "A crisp, modern villa in a low-density gated community on Golf Course Extension Road. Open-plan living with floor-to-ceiling glass, a plunge pool, a rooftop terrace for evenings, and a spa-style master bath." +
      NOTE,
    property_type: "villa",
    listing_type: "sale",
    price: 68_000_000,
    is_negotiable: true,
    bedrooms: 4,
    bathrooms: 4,
    area: 4300,
    area_unit: "sqft",
    furnishing: "semi_furnished",
    city: "Gurgaon",
    locality: "Sector 65, Golf Course Extension Road",
    status: "available",
    is_featured: true,
    photos: ["1512917774080-9991f1c4c750", "1586023492125-27b2c045efd7", "1600566752355-35792bedcfea"],
  },
  {
    slug: "demo-4-bhk-independent-house-sector-150-noida",
    title: "4 BHK Independent House for Rent",
    description:
      "Contemporary independent house in a green, quiet pocket of Sector 150. Four bedrooms, a home office, a private garden and two covered parking spaces. Easy access to the Noida–Greater Noida Expressway." +
      NOTE,
    property_type: "independent_house",
    listing_type: "rent",
    price: 120_000,
    is_negotiable: false,
    bedrooms: 4,
    bathrooms: 4,
    area: 3600,
    area_unit: "sqft",
    furnishing: "semi_furnished",
    city: "Noida",
    locality: "Sector 150",
    status: "rented",
    is_featured: false,
    photos: ["1600566753190-17f0baa2a6c3", "1502672260266-1c1ef2d93688", "1505693416388-ac5ce068fe85"],
  },
]

const photoUrl = (id: string, params: string) => `https://images.unsplash.com/photo-${id}?${params}`

async function fetchBytes(target: string) {
  const res = await fetch(target)
  if (!res.ok) throw new Error(`${res.status} for ${target}`)
  return new Uint8Array(await res.arrayBuffer())
}

async function ensureAdmin() {
  if (!adminEmail || !adminPassword) {
    console.log("• ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin user (see README → Admin access).")
    return
  }
  const created = await db.auth.admin.createUser({ email: adminEmail, password: adminPassword, email_confirm: true })
  let userId = created.data.user?.id
  if (!userId) {
    const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 })
    if (error) throw error
    userId = data.users.find((u) => u.email?.toLowerCase() === adminEmail.toLowerCase())?.id
    if (!userId) throw created.error ?? new Error("Could not create or find the admin user")
  }
  const { error } = await db.from("admin_users").upsert({ user_id: userId })
  if (error) throw error
  console.log(`• Admin ready: ${adminEmail}`)
}

async function removeOldDemos() {
  const { data, error } = await db.from("properties").select("id, property_images(storage_path)").like("slug", "demo-%")
  if (error) throw error
  if (!data.length) return
  const paths = data.flatMap((p) => p.property_images.map((i) => i.storage_path))
  if (paths.length) await db.storage.from(BUCKET).remove(paths)
  const { error: delError } = await db.from("properties").delete().in("id", data.map((p) => p.id))
  if (delError) throw delError
  console.log(`• Removed ${data.length} previous demo listings`)
}

async function seedListing({ photos, ...listing }: Seed, index: number) {
  // Stagger created_at so "Newest first" has a stable, realistic order.
  const created_at = new Date(Date.now() - index * 36 * 3600 * 1000).toISOString()
  const { data: row, error } = await db
    .from("properties")
    .insert({ ...listing, created_at, is_published: true })
    .select("id")
    .single()
  if (error) throw new Error(`${listing.slug}: ${error.message}`)

  let sort = 0
  for (const id of photos) {
    try {
      // Unsplash's CDN resizes and encodes for us: a 2000×1333 WebP and a 16px JPEG for the blur placeholder.
      const [full, tiny] = await Promise.all([
        fetchBytes(photoUrl(id, "w=2000&h=1333&fit=crop&q=78&fm=webp")),
        fetchBytes(photoUrl(id, "w=16&h=11&fit=crop&q=40&fm=jpg&cs=strip")), // cs=strip drops the ICC profile: ~0.5 KB, not 4 KB
      ])
      const path = `properties/${row.id}/${randomUUID()}.webp`
      const { error: upError } = await db.storage
        .from(BUCKET)
        .upload(path, full, { contentType: "image/webp", cacheControl: "31536000" })
      if (upError) throw upError
      const { error: imgError } = await db.from("property_images").insert({
        property_id: row.id,
        storage_path: path,
        alt_text: `${listing.title} – photo ${sort + 1}`,
        sort_order: sort,
        width: 2000,
        height: 1333,
        blur_data_url: `data:image/jpeg;base64,${Buffer.from(tiny).toString("base64")}`,
      })
      if (imgError) {
        await db.storage.from(BUCKET).remove([path])
        throw imgError
      }
      sort += 1
    } catch (e) {
      console.warn(`  ! skipped photo ${id}: ${e instanceof Error ? e.message : e}`)
    }
  }

  // A listing without photos must not be public (same rule as the admin).
  if (sort === 0) await db.from("properties").update({ is_published: false }).eq("id", row.id)
  console.log(`• ${listing.slug} (${sort} photo${sort === 1 ? "" : "s"})`)
}

await ensureAdmin()
await removeOldDemos()
for (const [i, listing] of LISTINGS.entries()) await seedListing(listing, i)
console.log("\nDone. Restart `pnpm dev` (or save a settings change in the admin) to refresh cached pages.")
