# Parmar Properties — property portfolio website

A fast, premium portfolio site for a single real estate business, with a private admin area the owner uses to
manage listings, photos, enquiries and site content.

- **Public site:** home, property search with filters, property pages with gallery and WhatsApp enquiry, About, Contact.
- **Admin (`/admin`):** listings with drag-and-drop photos, enquiries inbox, company settings.
- **Stack:** Next.js 16 (App Router, Cache Components), TypeScript strict, Tailwind CSS v4, shadcn/ui (Radix),
  Motion, Supabase (Postgres, Auth, Storage), Zod, React Hook Form. Deploys to Vercel.

Deployment: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) · Owner's guide: [docs/CLIENT_GUIDE.md](docs/CLIENT_GUIDE.md)

---

## Local setup

Needs Node 22+ (developed on 26), pnpm 10, and Docker Desktop (for local Supabase).

```bash
pnpm install
pnpm db:start                 # starts local Supabase in Docker, applies supabase/migrations
cp .env.example .env.local    # then paste the API URL, anon key and service_role key that db:start printed
#   also set ADMIN_EMAIL and ADMIN_PASSWORD (local login) in .env.local
pnpm seed:demo                # creates your local admin login + 8 sample listings with photos
pnpm dev                      # http://localhost:3000  ·  admin: http://localhost:3000/admin
```

Local tools started by `db:start`: Studio at http://127.0.0.1:54323 (browse tables and storage) and Mailpit at
http://127.0.0.1:54324 (catches password-reset emails).

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js dev server / production build / serve the build |
| `pnpm typecheck` · `pnpm lint` · `pnpm test` | TypeScript, ESLint, unit tests (`node --test`, no framework) |
| `pnpm db:start` · `db:stop` · `db:reset` | Local Supabase; `db:reset` re-applies migrations to an empty database |
| `pnpm db:types` | Regenerates `src/types/database.ts` from the local database |
| `pnpm db:test` | Row Level Security tests (`supabase/tests/rls.test.sql`, pgTAP) |
| `pnpm seed:demo` | Local admin + sample listings (refuses to run against a non-local Supabase) |
| `pnpm test:e2e [url]` | Browser end-to-end run in headless Chrome against a running build (local Supabase only) |

### Demo content vs real data

Sample listings all have slugs starting with `demo-`, end their description with *"This is a sample listing…"*,
show a **Demo** badge in the admin, and are removed in one click: **Admin → Properties → Remove demo listings**.
The sample homepage/About/login photos in `public/images/*-demo.jpg` are only used until the owner uploads their
own in **Settings**. No testimonials or statistics are seeded: those sections stay hidden until real ones are entered.

---

## How it fits together

```
src/
  app/(website)/        public pages — static, cached with 'use cache' + cacheTag('properties' | 'settings')
  app/admin/            login, reset-password, and (dashboard)/ pages — per-request, behind requireAdmin()
  app/auth/callback/    password-reset link handler
  app/api/keepalive/    daily ping so the Supabase free tier does not pause
  proxy.ts              (Next 16's middleware) refreshes the session on /admin only
  components/           ui/ (shadcn + lorrigo-v2 ports), motion/, website/, properties/, admin/
  lib/
    data/               all database reads (public = cached anon client; admin = session client)
    actions/            all writes (Server Actions), each validated with Zod and starting with requireAdmin()
    validations/        Zod schemas shared by forms and actions
    supabase/           browser, server (cookie session) and public (cookie-less, cacheable) clients
supabase/migrations/    schema, RLS, storage bucket   ·   supabase/tests/   RLS tests
scripts/seed-demo.ts    local seed (the only code that uses the service-role key)
```

**Caching.** Public reads use a cookie-less anon client inside `'use cache'`, so pages are prerendered and served
from the cache; RLS means that client can only ever see published listings. Every admin mutation calls
`updateTag(...)`, so the public site reflects changes on the next request.

**Images.** The browser resizes photos to max 2400 px WebP (~300–500 KB) and makes a blur placeholder, then
uploads straight to Supabase Storage through a one-time signed URL (Server Actions cap bodies at 1 MB). The bucket
enforces 5 MB and JPEG/PNG/WebP. A database row is only written after the upload succeeds, and the file is deleted
if that write fails; deleting a photo or listing deletes its files.

**Motion.** `motion/react` with `LazyMotion` + `domAnimation` (lightbox loads `domMax` on demand) and
`MotionConfig reducedMotion="user"`. Above-the-fold hero animation is CSS so it never delays the first paint.

---

## Security model

- **Admin = allowlist, not "signed in".** A user is an admin only if their id is in `public.admin_users`.
  `requireAdmin()` (`src/lib/auth.ts`) verifies the session with `supabase.auth.getUser()` and checks that table at
  the top of **every** admin page and Server Action. The sign-in action signs non-admins straight back out.
- **RLS on every table** (`supabase/migrations/20261216000002_rls.sql`): anon can read published listings, their
  photos and public settings, and insert enquiries (only for published listings); everything else requires
  `is_admin()`. Storage writes require `is_admin()` too.
- **No service-role key in the app.** The site runs entirely on the anon key plus the admin's own session. The
  service-role key exists only in a developer's `.env.local` for `seed:demo`.
- **Validation:** Zod on every Server Action; DB CHECK constraints as a second layer; filters go through the query
  builder (no hand-built filter strings; `%`/`_` escaped in searches).
- **Headers:** `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Permissions-Policy`,
  HSTS (`next.config.ts`). Public sign-ups are disabled (`supabase/config.jsonc`; also switch off in the hosted
  dashboard).
- **Spam:** a hidden honeypot field plus length limits. No rate limiting (see *Known limits*).

---

## Testing checklist

Automated:

```bash
pnpm typecheck && pnpm lint && pnpm test   # types, lint, unit tests (formatting, WhatsApp text, slugs, filters)
pnpm db:test                               # 41 RLS assertions: anon, signed-in non-admin, admin
pnpm build
grep -rl "service_role\|SERVICE_ROLE" .next/static && echo "LEAK" || echo "no service key in client bundles"
pnpm start &                               # then, in another terminal:
pnpm test:e2e                              # 32 browser checks, cleans up after itself (screenshots in .e2e/)
```

`pnpm test:e2e` covers manual steps 1–10 below plus a settings change. Each settings save must reach the
already-cached property pages, and every page must still return 200 afterwards. It also checks that nothing
is left invisible under reduced motion and that the browser logs no errors (hydration included). It needs
Google Chrome (`CHROME_PATH` to override) and writes test data, so it refuses to run unless
`NEXT_PUBLIC_SUPABASE_URL` points at the local stack.

Manual (local Supabase, emails in Mailpit):

1. Sign in as the admin. Sign in as a non-admin user (create one in Studio) → rejected with "not authorised".
2. Add a property → it saves as a draft; the Published switch is disabled until a photo exists.
3. Upload 3 photos (progress shows), drag to reorder, "Set as cover", edit a description, then publish.
4. It appears on `/properties` and, if Featured, on the homepage.
5. Filter by type/city/price, sort, page through results; the URL keeps the filters.
6. On the property page, the WhatsApp link opens with the title, price, location and link filled in.
7. Unpublish → the public URL shows "not found".
8. Give two properties the same web address → friendly error with a suggestion.
9. Send the contact form and a property enquiry → both appear in **Admin → Enquiries**.
10. Delete the property → its files are gone from Storage (Studio → Storage).
11. "Forgot password?" → email in Mailpit → link → choose a new password → lands in the admin.
12. Check 375 px, 768 px and 1440 px widths; turn on "reduce motion" in the OS and confirm nothing animates and
    all content is visible; Lighthouse on home and a property page (target ≥ 90 Performance/Accessibility/SEO).

---

## Known limits (deliberate, to stay within budget)

- **Vercel Hobby is for non-commercial use.** A business site should be on Vercel Pro (~US$20/month) — see
  DEPLOYMENT.md.
- **Supabase free tier pauses after ~7 days without database activity.** `/api/keepalive` runs daily via Vercel
  Cron to prevent that (or use Supabase Pro).
- **No email alert for new enquiries.** WhatsApp is the main channel and the admin shows a "new" count. Add an email
  (e.g. Resend) if the owner wants one.
- **Spam:** honeypot only. If spam appears, add a Vercel Firewall rate-limit rule for the contact pages.
- **Maps:** a "View on Google Maps" link, not an embedded map (an embed needs a Google API key with billing).
- **Unknown or unpublished property URLs** show the "not found" page with `noindex`, but browsers receive HTTP
  200 rather than 404, because with Cache Components the page shell starts streaming before the listing lookup
  finishes. Googlebot gets a real 404 (tested), so Google drops the page; social preview bots (Facebook, X)
  get 200 with `noindex`. A true 404 for everyone would need a database lookup in `proxy.ts` on every listing view.
- **Password-reset emails** use Supabase's built-in mailer, which is rate-limited; set up custom SMTP for production.
