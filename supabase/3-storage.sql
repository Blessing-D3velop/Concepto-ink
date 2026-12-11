-- Concepto Ink: photo storage for uploads from the admin dashboard. Run this THIRD.
insert into storage.buckets (id, name, public) values ('ci-images', 'ci-images', true)
on conflict (id) do nothing;

drop policy if exists "ci public read images" on storage.objects;
create policy "ci public read images" on storage.objects for select using (bucket_id = 'ci-images');

drop policy if exists "ci admin upload images" on storage.objects;
create policy "ci admin upload images" on storage.objects for insert to authenticated
with check (bucket_id = 'ci-images' and ci_is_admin());

drop policy if exists "ci admin update images" on storage.objects;
create policy "ci admin update images" on storage.objects for update to authenticated
using (bucket_id = 'ci-images' and ci_is_admin());

drop policy if exists "ci admin delete images" on storage.objects;
create policy "ci admin delete images" on storage.objects for delete to authenticated
using (bucket_id = 'ci-images' and ci_is_admin());
