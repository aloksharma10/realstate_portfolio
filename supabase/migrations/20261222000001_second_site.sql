-- Two websites can share this database: the same listings, enquiries inbox and admin, but each site has its own
-- company details. Which site a deployment is comes from NEXT_PUBLIC_SITE (src/lib/site.ts); keep the allowed
-- keys below in sync with SITES there.

-- site_settings.id was a boolean that forced exactly one row. It becomes the site key; the existing row is 'main'.
-- The 'second' row is NOT created here: the previous version of the website expects a single row, so it is added
-- the first time the owner saves Admin → Settings for the second site.
alter table public.site_settings drop constraint site_settings_id_check;
alter table public.site_settings alter column id drop default;
alter table public.site_settings alter column id type text using 'main';
alter table public.site_settings alter column id set default 'main';
alter table public.site_settings add constraint site_settings_id_check check (id in ('main', 'second'));

-- A new site must bring its own name instead of silently inheriting the first company's.
alter table public.site_settings alter column company_name drop default;

create policy "Admin adds a site's settings"
  on public.site_settings for insert
  to authenticated
  with check ((select public.is_admin()));

-- Which website an enquiry came from, so replies use the right company name.
alter table public.enquiries
  add column site text not null default 'main' check (site in ('main', 'second'));
