-- Row Level Security. Every table in the exposed `public` schema has RLS on.
-- Principle: the public (anon) role can read what the website shows and submit enquiries — nothing else.
-- Being signed in is not enough to write: the user must also be listed in public.admin_users.

-- ---------------------------------------------------------------------------
-- is_admin(): security definer so it can read admin_users without exposing that table.
-- Policies call it as (select public.is_admin()) so Postgres evaluates it once per statement.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.reorder_property_images(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_property_images(uuid, uuid[]) to authenticated;

alter table public.properties      enable row level security;
alter table public.property_images enable row level security;
alter table public.site_settings   enable row level security;
alter table public.enquiries       enable row level security;
alter table public.admin_users     enable row level security;

-- ---------------------------------------------------------------------------
-- properties
-- ---------------------------------------------------------------------------
create policy "Published properties are public"
  on public.properties for select
  to anon, authenticated
  using (is_published or (select public.is_admin()));

create policy "Admin inserts properties"
  on public.properties for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin updates properties"
  on public.properties for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin deletes properties"
  on public.properties for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- property_images — visible only when the parent property is visible
-- ---------------------------------------------------------------------------
create policy "Images of published properties are public"
  on public.property_images for select
  to anon, authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.properties p
      where p.id = property_images.property_id and p.is_published
    )
  );

create policy "Admin inserts images"
  on public.property_images for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admin updates images"
  on public.property_images for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin deletes images"
  on public.property_images for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- site_settings — public read (contains only public-facing fields), admin update
-- ---------------------------------------------------------------------------
create policy "Settings are public"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Admin updates settings"
  on public.site_settings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- enquiries — anyone may submit; only the admin may read or manage
-- ---------------------------------------------------------------------------
create policy "Anyone submits an enquiry"
  on public.enquiries for insert
  to anon, authenticated
  with check (
    status = 'new'
    and (
      property_id is null
      or exists (select 1 from public.properties p where p.id = enquiries.property_id and p.is_published)
    )
  );

create policy "Admin reads enquiries"
  on public.enquiries for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admin updates enquiries"
  on public.enquiries for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admin deletes enquiries"
  on public.enquiries for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- admin_users — a user may see only their own row (used to confirm admin status).
-- No insert/update/delete policies: admins are added with SQL by the developer.
-- ---------------------------------------------------------------------------
create policy "Admins see their own row"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));
