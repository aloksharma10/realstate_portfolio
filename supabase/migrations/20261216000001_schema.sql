-- Parmar Properties — core schema.
-- Enumerations are CHECK constraints rather than Postgres enums: adding a value later is a one-line
-- constraint swap instead of an ALTER TYPE dance. Keep these lists in sync with src/lib/constants.ts.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------
create table public.properties (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (char_length(title) between 3 and 160),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  description     text check (char_length(description) <= 10000),
  price           numeric(14, 2) check (price >= 0),          -- null = "Price on request"
  currency        text not null default 'INR' check (currency in ('INR')),
  is_negotiable   boolean not null default false,
  property_type   text not null default 'apartment' check (property_type in
                    ('apartment', 'villa', 'independent_house', 'builder_floor', 'plot', 'commercial', 'office', 'shop')),
  listing_type    text not null default 'sale' check (listing_type in ('sale', 'rent')),
  bedrooms        integer check (bedrooms between 0 and 50),
  bathrooms       integer check (bathrooms between 0 and 50),
  area            numeric(12, 2) check (area > 0),
  area_unit       text not null default 'sqft' check (area_unit in ('sqft', 'sqyd', 'acre')),
  furnishing      text check (furnishing in ('unfurnished', 'semi_furnished', 'fully_furnished')),
  city            text check (char_length(city) <= 80),
  locality        text check (char_length(locality) <= 120),
  address         text check (char_length(address) <= 300),
  google_maps_url text check (google_maps_url ~ '^https://'),
  status          text not null default 'available' check (status in ('available', 'sold', 'rented')),
  is_featured     boolean not null default false,
  is_published    boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- One lower-cased column for the public search box (title + locality + city), so the app can use a
  -- single parameterised ILIKE instead of assembling an OR filter string from user input.
  search_text     text generated always as (
                    lower(title || ' ' || coalesce(locality, '') || ' ' || coalesce(city, ''))
                  ) stored
);

create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

-- Public listing: newest published first (the default sort), and the featured strip on the homepage.
create index properties_published_created_idx on public.properties (created_at desc) where is_published;
create index properties_featured_idx on public.properties (created_at desc) where is_published and is_featured;
create index properties_city_idx on public.properties (city);
create index properties_type_idx on public.properties (property_type);
create index properties_listing_type_idx on public.properties (listing_type);
create index properties_status_idx on public.properties (status);
create index properties_price_idx on public.properties (price) where is_published;

-- ---------------------------------------------------------------------------
-- property_images  (binary data lives in Storage; only the path is stored here)
-- ---------------------------------------------------------------------------
create table public.property_images (
  id            uuid primary key default gen_random_uuid(),
  property_id   uuid not null references public.properties (id) on delete cascade,
  storage_path  text not null unique check (storage_path ~ '^properties/[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|jpeg|png)$'),
  alt_text      text check (char_length(alt_text) <= 200),
  sort_order    integer not null default 0,
  width         integer check (width > 0),
  height        integer check (height > 0),
  blur_data_url text check (char_length(blur_data_url) <= 4000),
  created_at    timestamptz not null default now()
);

-- sort_order 0 is the cover image.
create index property_images_order_idx on public.property_images (property_id, sort_order);

-- Reorder every image of one property in a single atomic statement.
-- security invoker: the caller's RLS applies, so only an admin can reorder.
create or replace function public.reorder_property_images(p_property_id uuid, p_image_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.property_images as pi
     set sort_order = ord.idx - 1
    from unnest(p_image_ids) with ordinality as ord(id, idx)
   where pi.id = ord.id
     and pi.property_id = p_property_id;
$$;

-- ---------------------------------------------------------------------------
-- site_settings  (exactly one row; everything in it is public by design)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id                boolean primary key default true check (id),
  company_name      text not null default 'Parmar Properties' check (char_length(company_name) <= 100),
  logo_path         text check (logo_path ~ '^site/'),
  phone             text check (char_length(phone) <= 30),
  whatsapp_number   text check (char_length(whatsapp_number) <= 30),
  email             text check (char_length(email) <= 200),
  address           text check (char_length(address) <= 300),
  office_maps_url   text check (office_maps_url ~ '^https://'),
  about_description text check (char_length(about_description) <= 5000),
  hero_heading      text check (char_length(hero_heading) <= 140),
  hero_description  text check (char_length(hero_description) <= 400),
  hero_image_path   text check (hero_image_path ~ '^site/'),
  about_image_path  text check (about_image_path ~ '^site/'),
  social_links      jsonb not null default '{}'::jsonb check (jsonb_typeof(social_links) = 'object'),
  -- Repeatable homepage/about content (stats, why-choose-us, testimonials, mission, values, team).
  -- Shape is validated by Zod in src/lib/validations/settings.ts on every write.
  page_content      jsonb not null default '{}'::jsonb check (jsonb_typeof(page_content) = 'object'),
  updated_at        timestamptz not null default now()
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- The single settings row. Contact details are left empty on purpose: the owner fills them in from
-- /admin/settings, so nothing fake ever reaches the live site.
insert into public.site_settings (id, company_name, hero_heading, hero_description, about_description, page_content)
values (
  true,
  'Parmar Properties',
  'Find a home that fits the way you live',
  'A hand-picked portfolio of apartments, villas and commercial spaces — every listing personally verified by our team.',
  'Parmar Properties is a real estate consultancy helping families and investors buy, sell and rent property with clear advice and honest pricing.',
  jsonb_build_object(
    'why_choose_us', jsonb_build_array(
      jsonb_build_object('title', 'Verified listings', 'description', 'We visit and check every property before it goes live.'),
      jsonb_build_object('title', 'Local expertise', 'description', 'Advice grounded in the neighbourhoods we work in every day.'),
      jsonb_build_object('title', 'Transparent pricing', 'description', 'Clear numbers up front, with no surprise charges later.'),
      jsonb_build_object('title', 'End-to-end support', 'description', 'From the first visit to paperwork and handover.')
    ),
    'stats', jsonb_build_array(),
    'testimonials', jsonb_build_array(),
    'values', jsonb_build_array(),
    'team', jsonb_build_array()
  )
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- enquiries
-- ---------------------------------------------------------------------------
create table public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties (id) on delete set null,
  name        text not null check (char_length(name) between 2 and 100),
  email       text check (char_length(email) <= 200),
  phone       text not null check (char_length(phone) between 7 and 20),
  message     text check (char_length(message) <= 2000),
  source      text not null default 'contact' check (source in ('contact', 'property')),
  status      text not null default 'new' check (status in ('new', 'handled')),
  created_at  timestamptz not null default now()
);

create index enquiries_created_idx on public.enquiries (created_at desc);
create index enquiries_property_idx on public.enquiries (property_id);

-- ---------------------------------------------------------------------------
-- admin_users  (explicit allowlist — being signed in is NOT enough to be an admin)
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
