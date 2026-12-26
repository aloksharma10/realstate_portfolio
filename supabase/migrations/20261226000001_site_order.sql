-- Each website shows the shared listings in its own order (Admin → Properties → Arrange order).
-- site_positions holds one number per website, e.g. {"main": 1, "second": 4}; a lower number comes first.
-- A listing with no number for a website (one published after the last arrangement) comes before the numbered ones,
-- newest first, so a new listing is never buried at the bottom.
alter table public.properties
  add column site_positions jsonb not null default '{}'::jsonb check (jsonb_typeof(site_positions) = 'object');

-- Rearranging is not an edit of the listing: it must not change updated_at, which drives the dashboard's
-- "Recently updated" list and the sitemap dates Google reads. Only set_site_order() below changes site_positions, and
-- it changes nothing else.
drop trigger properties_set_updated_at on public.properties;
create trigger properties_set_updated_at
  before update on public.properties
  for each row
  when (old.site_positions is not distinct from new.site_positions)
  execute function public.set_updated_at();

-- Saves one website's whole order in one statement: the listings passed in get 1, 2, 3…, every other listing loses
-- its number for that website. security invoker: the caller's RLS applies, so only an admin changes anything.
create or replace function public.set_site_order(p_site text, p_property_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.properties as p
     set site_positions = case
           when array_position(p_property_ids, p.id) is null then p.site_positions - p_site
           else p.site_positions || jsonb_build_object(p_site, array_position(p_property_ids, p.id))
         end
   where p.site_positions ? p_site or p.id = any(p_property_ids);
$$;

revoke all on function public.set_site_order(text, uuid[]) from public, anon;
grant execute on function public.set_site_order(text, uuid[]) to authenticated;
