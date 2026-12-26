-- Row Level Security tests. Run with: pnpm db:test   (= supabase test db, needs `pnpm db:start`)
-- Everything runs in one transaction and is rolled back, so it never touches real data.
begin;
create extension if not exists pgtap with schema extensions;

select plan(56);

-- ---------------------------------------------------------------------------
-- Fixtures (inserted as the migration owner, so RLS does not apply here)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role)
values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'admin@rls.test', 'authenticated', 'authenticated'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'visitor@rls.test', 'authenticated', 'authenticated');
insert into public.admin_users (user_id) values ('aaaaaaaa-0000-4000-8000-000000000001');

insert into public.properties (id, title, slug, city, is_published)
values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Published villa', 'rls-published-villa', 'Gurgaon', true),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'Draft flat', 'rls-draft-flat', 'Gurgaon', false);

insert into public.property_images (id, property_id, storage_path, sort_order)
values
  ('cccccccc-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001',
   'properties/bbbbbbbb-0000-4000-8000-000000000001/cccccccc-0000-4000-8000-000000000001.webp', 0),
  ('cccccccc-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000001',
   'properties/bbbbbbbb-0000-4000-8000-000000000001/cccccccc-0000-4000-8000-000000000002.webp', 1),
  ('cccccccc-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000002',
   'properties/bbbbbbbb-0000-4000-8000-000000000002/cccccccc-0000-4000-8000-000000000003.webp', 0);

-- ===========================================================================
-- 1. Anonymous visitor
-- ===========================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is(public.is_admin(), false, 'anon: is_admin() is false');
select results_eq(
  $$ select slug from public.properties where slug like 'rls-%' $$,
  $$ values ('rls-published-villa') $$,
  'anon: sees only published properties'
);
select results_eq(
  $$ select count(*)::int from public.property_images where property_id = 'bbbbbbbb-0000-4000-8000-000000000002' $$,
  $$ values (0) $$,
  'anon: cannot see photos of a draft'
);
select results_eq(
  $$ select count(*)::int from public.property_images where property_id = 'bbbbbbbb-0000-4000-8000-000000000001' $$,
  $$ values (2) $$,
  'anon: sees photos of a published property'
);
select throws_ok(
  $$ insert into public.properties (title, slug) values ('Spam', 'rls-spam') $$,
  '42501', null, 'anon: cannot create a property'
);
select is_empty(
  $$ update public.properties set title = 'Hacked' where slug = 'rls-published-villa' returning id $$,
  'anon: cannot edit a property'
);
select is_empty(
  $$ delete from public.properties where slug = 'rls-published-villa' returning id $$,
  'anon: cannot delete a property'
);
select is_empty(
  $$ delete from public.property_images returning id $$,
  'anon: cannot delete photos'
);
select lives_ok(
  $$ insert into public.enquiries (name, phone, message) values ('Asha', '9810000000', 'Hello') $$,
  'anon: can send a general enquiry'
);
select lives_ok(
  $$ insert into public.enquiries (name, phone, property_id, source)
     values ('Ravi', '9810000001', 'bbbbbbbb-0000-4000-8000-000000000001', 'property') $$,
  'anon: can enquire about a published property'
);
select throws_ok(
  $$ insert into public.enquiries (name, phone, property_id) values ('Ravi', '9810000001', 'bbbbbbbb-0000-4000-8000-000000000002') $$,
  '42501', null, 'anon: cannot enquire about a draft (no probing for hidden listings)'
);
select throws_ok(
  $$ insert into public.enquiries (name, phone, status) values ('Bot', '9810000002', 'handled') $$,
  '42501', null, 'anon: cannot submit a pre-handled enquiry'
);
select is_empty($$ select id from public.enquiries $$, 'anon: cannot read enquiries');
select isnt_empty($$ select company_name from public.site_settings $$, 'anon: can read public settings');
select is_empty(
  $$ update public.site_settings set company_name = 'Hacked' returning id $$,
  'anon: cannot change settings'
);
select throws_ok(
  $$ insert into public.site_settings (id, company_name) values ('second', 'Hacked') $$,
  '42501', null, 'anon: cannot create settings for a site'
);
select lives_ok(
  $$ insert into public.enquiries (name, phone, site) values ('Meera', '9810000003', 'second') $$,
  'anon: can send an enquiry from the second site'
);
select throws_ok(
  $$ insert into public.enquiries (name, phone, site) values ('Meera', '9810000004', 'unknown') $$,
  '23514', null, 'anon: an unknown site is rejected'
);
select is_empty($$ select user_id from public.admin_users $$, 'anon: cannot list admins');
select throws_ok(
  $$ insert into public.admin_users (user_id) values ('aaaaaaaa-0000-4000-8000-000000000002') $$,
  '42501', null, 'anon: cannot make anyone an admin'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('property-images', 'properties/anon-upload.webp') $$,
  '42501', null, 'anon: cannot upload to storage'
);
select throws_ok(
  $$ select public.reorder_property_images('bbbbbbbb-0000-4000-8000-000000000001',
       array['cccccccc-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001']::uuid[]) $$,
  '42501', null, 'anon: cannot call the reorder function'
);
select throws_ok(
  $$ select public.set_site_order('main', array['bbbbbbbb-0000-4000-8000-000000000001']::uuid[]) $$,
  '42501', null, 'anon: cannot arrange a website''s listings'
);
reset role;

-- ===========================================================================
-- 2. Signed-in user who is NOT on the admin allowlist
-- ===========================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}', true);

select is(public.is_admin(), false, 'non-admin: is_admin() is false');
select results_eq(
  $$ select slug from public.properties where slug like 'rls-%' $$,
  $$ values ('rls-published-villa') $$,
  'non-admin: sees only published properties'
);
select throws_ok(
  $$ insert into public.properties (title, slug) values ('Spam', 'rls-spam') $$,
  '42501', null, 'non-admin: cannot create a property'
);
select is_empty(
  $$ update public.properties set is_published = true where slug = 'rls-draft-flat' returning id $$,
  'non-admin: cannot publish a draft'
);
select is_empty($$ select id from public.enquiries $$, 'non-admin: cannot read enquiries');
select is_empty(
  $$ update public.site_settings set company_name = 'Hacked' returning id $$,
  'non-admin: cannot change settings'
);
select throws_ok(
  $$ insert into public.site_settings (id, company_name) values ('second', 'Hacked') $$,
  '42501', null, 'non-admin: cannot create settings for a site'
);
select is_empty($$ select user_id from public.admin_users $$, 'non-admin: has no admin row');
select throws_ok(
  $$ insert into public.admin_users (user_id) values ('aaaaaaaa-0000-4000-8000-000000000002') $$,
  '42501', null, 'non-admin: cannot promote themselves'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('property-images', 'properties/user-upload.webp') $$,
  '42501', null, 'non-admin: cannot upload to storage'
);
select lives_ok(
  $$ select public.reorder_property_images('bbbbbbbb-0000-4000-8000-000000000001',
       array['cccccccc-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001']::uuid[]) $$,
  'non-admin: reorder call runs...'
);
reset role;
select results_eq(
  $$ select sort_order from public.property_images where id = 'cccccccc-0000-4000-8000-000000000001' $$,
  $$ values (0) $$,
  '...but changes nothing'
);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$ select public.set_site_order('main', array['bbbbbbbb-0000-4000-8000-000000000001']::uuid[]) $$,
  'non-admin: arrange call runs...'
);
reset role;
select results_eq(
  $$ select site_positions from public.properties where id = 'bbbbbbbb-0000-4000-8000-000000000001' $$,
  $$ values ('{}'::jsonb) $$,
  '...but changes nothing'
);

-- ===========================================================================
-- 3. Admin
-- ===========================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is(public.is_admin(), true, 'admin: is_admin() is true');
select results_eq(
  $$ select count(*)::int from public.properties where slug like 'rls-%' $$,
  $$ values (2) $$,
  'admin: sees drafts too'
);
select lives_ok(
  $$ insert into public.properties (title, slug, city) values ('New listing', 'rls-new-listing', 'Noida') $$,
  'admin: can create a property'
);
select isnt_empty(
  $$ update public.properties set is_published = true where slug = 'rls-draft-flat' returning id $$,
  'admin: can publish'
);
select results_eq(
  $$ select count(*)::int from public.enquiries where phone in ('9810000000', '9810000001') $$,
  $$ values (2) $$,
  'admin: reads the enquiries visitors sent'
);
select isnt_empty(
  $$ update public.enquiries set status = 'handled' where phone = '9810000000' returning id $$,
  'admin: can mark an enquiry handled'
);
select isnt_empty(
  $$ update public.site_settings set phone = '+91 98100 00000' returning id $$,
  'admin: can change settings'
);
select results_eq(
  $$ select phone, site from public.enquiries where phone in ('9810000000', '9810000003') order by phone $$,
  $$ values ('9810000000', 'main'), ('9810000003', 'second') $$,
  'admin: sees which site each enquiry came from'
);
select throws_ok(
  $$ insert into public.site_settings (id) values ('second') $$,
  '23502', null, 'admin: a new site needs its own company name'
);
select lives_ok(
  $$ insert into public.site_settings (id, company_name, phone) values ('second', 'Second Co', '+91 90000 00000')
     on conflict (id) do update set company_name = excluded.company_name, phone = excluded.phone $$,
  'admin: can save the second site''s settings'
);
select isnt_empty(
  $$ select 1 from public.site_settings where id = 'main' and company_name <> 'Second Co' and phone = '+91 98100 00000' $$,
  'admin: saving the second site leaves the main site alone'
);
select throws_ok(
  $$ insert into public.site_settings (id, company_name) values ('third', 'Third Co') $$,
  '23514', null, 'admin: only known sites can have settings'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('property-images', 'site/admin-upload.webp') $$,
  'admin: can upload to storage'
);
select lives_ok(
  $$ select public.reorder_property_images('bbbbbbbb-0000-4000-8000-000000000001',
       array['cccccccc-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001']::uuid[]) $$,
  'admin: can reorder photos'
);
select results_eq(
  $$ select id::text from public.property_images where property_id = 'bbbbbbbb-0000-4000-8000-000000000001' order by sort_order $$,
  $$ values ('cccccccc-0000-4000-8000-000000000002'), ('cccccccc-0000-4000-8000-000000000001') $$,
  'admin: new order is saved (first photo = cover)'
);
-- now() is fixed for the whole transaction, so give the listing an old updated_at first (triggers off for that one
-- write) — otherwise "unchanged" could not be told apart from "bumped".
reset role;
set local session_replication_role = replica;
update public.properties set updated_at = '2000-01-01T00:00:00Z' where id = 'bbbbbbbb-0000-4000-8000-000000000001';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$ select public.set_site_order('second', array['bbbbbbbb-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000001']::uuid[]) $$,
  'admin: can arrange a website''s listings'
);
select results_eq(
  $$ select id::text, site_positions from public.properties where slug like 'rls-%' and slug <> 'rls-new-listing' order by site_positions->'second' $$,
  $$ values ('bbbbbbbb-0000-4000-8000-000000000002', '{"second": 1}'::jsonb), ('bbbbbbbb-0000-4000-8000-000000000001', '{"second": 2}'::jsonb) $$,
  'admin: the order is saved for that website only'
);
select is(
  (select updated_at from public.properties where id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  '2000-01-01T00:00:00Z'::timestamptz,
  'admin: arranging does not count as editing the listing (updated_at unchanged)'
);
select isnt_empty(
  $$ delete from public.properties where slug = 'rls-new-listing' returning id $$,
  'admin: can delete a property'
);
reset role;

select * from finish();
rollback;
