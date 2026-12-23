# Deployment

Supabase (database, login, photo storage) + Vercel (website) + your domain. About 30–45 minutes the first time.

## 0. Costs and two decisions to make first

| Item | Cost |
|---|---|
| Domain (.com / .in) | ~₹800–1,200 per year |
| Supabase Free | ₹0 — pauses after ~7 days without database activity; the daily keep-alive below prevents that |
| Vercel Hobby | ₹0 — **non-commercial use only** under Vercel's terms |
| Vercel Pro | ~US$20/month — the correct plan for a business website |

1. **Vercel plan.** A real estate business site is commercial use. Start on Pro, or accept the Hobby terms risk
   knowingly.
2. **Who owns the accounts.** Create Supabase, Vercel and the domain under the business owner's email (developer
   added as a member), so the business never depends on one person's login.

## 1. Supabase project

1. Create a project at supabase.com → region **Mumbai (ap-south-1)**. Save the database password in a password
   manager.
2. Link and push the schema from your machine:
   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <your-project-ref>    # from the project URL
   pnpm exec supabase db push                                  # applies supabase/migrations/*
   ```
   This creates the tables, Row Level Security policies, the `property-images` storage bucket and the default
   company settings row.
3. **Authentication → Sign In / Providers → Email:** turn **off** "Allow new users to sign up".
4. **Authentication → URL Configuration:**
   - Site URL: `https://www.yourdomain.com`
   - Redirect URLs: add `https://www.yourdomain.com/auth/callback**`
5. Optional but recommended: **Authentication → Emails → SMTP Settings** — connect a sender such as Resend (free
   tier) so password-reset emails come from your domain and are not rate-limited.
6. **Project Settings → API:** copy the Project URL and the `anon` `public` key. Do **not** copy the
   `service_role` key anywhere — the website does not use it.

## 2. Create the admin login

1. **Authentication → Users → Add user → Create new user**: the owner's email and a strong password, tick
   *Auto Confirm User*.
2. **SQL Editor**, run (with the same email):
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'owner@yourdomain.com';
   ```
   Being a Supabase user is not enough to manage the site — only users in `admin_users` are admins. To remove
   someone's access later: `delete from public.admin_users where user_id = (select id from auth.users where email = '…');`

## 3. Vercel

1. Import the Git repository in Vercel (framework: Next.js, defaults are fine).
2. **Settings → Environment Variables** (Production and Preview):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 1.6 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key from step 1.6 |
   | `NEXT_PUBLIC_SITE_URL` | `https://www.yourdomain.com` (no trailing slash) |
   | `CRON_SECRET` | output of `openssl rand -hex 32` |
   | `NEXT_PUBLIC_SITE` | leave unset for the main website; `second` for the second one (section 6) |

   Never add `SUPABASE_SERVICE_ROLE_KEY` to Vercel.
3. Deploy. `vercel.json` registers a daily cron that calls `/api/keepalive` (Vercel sends `CRON_SECRET`
   automatically), keeping the free Supabase project awake.

## 4. Domain (e.g. on Cloudflare)

1. Vercel → Project → **Settings → Domains** → add `www.yourdomain.com` and `yourdomain.com` (redirect the apex to
   `www`).
2. Create exactly the DNS records Vercel shows there. On Cloudflare set them to **DNS only (grey cloud)** — Vercel
   issues the SSL certificate and serves through its own CDN; proxying through Cloudflare as well causes
   certificate and caching problems.
3. Wait for Vercel to show the domains as valid, then open the site.

## 5. After the first deploy

1. Sign in at `https://www.yourdomain.com/admin` and fill in **Settings** (company name, logo, phone, WhatsApp,
   email, address, homepage photo and text).
2. Add real listings. Demo listings are only created by the local seed script, so production starts empty.
3. Check `https://www.yourdomain.com/sitemap.xml` and `/robots.txt`, then submit the sitemap in Google Search
   Console.
4. Test "Forgot password?" once end-to-end with the owner's email.

## 6. The second website (optional)

A second domain with its own company name and the modern layout, using the same database, listings and admin login.

1. **Update the database first:** `pnpm exec supabase db push`. The version of the site that is already live keeps
   working; only saving Admin → Settings is unavailable until step 2 is done. If you deploy the new code without this
   step, the build stops with a message about the missing migration and the old version stays online.
2. Deploy the new code to the existing Vercel project. Its settings stay as they are.
3. **Vercel → Add New → Project** and import the **same** Git repository again. Use the same environment variables as
   the first project, except:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SITE` | `second` |
   | `NEXT_PUBLIC_SITE_URL` | `https://www.seconddomain.com` |

4. Add the second domain to this new project (section 4).
5. **Supabase → Authentication → URL Configuration → Redirect URLs:** add
   `https://www.seconddomain.com/auth/callback**`, so "Forgot password?" also works there. Keep the first site's entry.
6. Sign in at `https://www.seconddomain.com/admin` (same login) → **Settings** → fill in the second company's name,
   phone, WhatsApp, logo and texts, and save. Until then the site shows the stand-in name "Property Listings" and no
   contact details.
7. Put the second company's name in `src/lib/site.ts` too. The "page not found" title uses it.

From then on, every push to the main branch updates both websites.

**Rolling back:** once the second company is saved, don't use Vercel's rollback to return to a deployment made before this
update. That older code expects only one company in the database, and its pages would fail to load. Later deployments
are safe to roll back to.

## Updating the site later

- Code: push to the main branch → Vercel deploys automatically.
- Database changes: add a new file in `supabase/migrations/`, test with `pnpm db:reset && pnpm db:test` locally,
  then `pnpm exec supabase db push`.
- Backups: Supabase Free has no point-in-time restore. Before big changes, export from
  **Database → Backups** (or `pnpm exec supabase db dump -f backup.sql`).
