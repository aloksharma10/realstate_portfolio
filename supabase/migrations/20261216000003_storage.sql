-- Storage bucket for property photos and site assets (logo, hero image).
--
-- Public read: images are served straight to next/image without signed URLs. Object names contain
-- random UUIDs, so photos of draft listings cannot be guessed.
-- The bucket itself enforces the size and type limits — this is the real trust boundary, because
-- files are uploaded from the browser via signed upload URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only the admin can list, upload, replace or delete objects in this bucket.
create policy "Admin reads property-images objects"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'property-images' and (select public.is_admin()));

create policy "Admin uploads to property-images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-images' and (select public.is_admin()));

create policy "Admin updates property-images objects"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'property-images' and (select public.is_admin()))
  with check (bucket_id = 'property-images' and (select public.is_admin()));

create policy "Admin deletes property-images objects"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'property-images' and (select public.is_admin()));
