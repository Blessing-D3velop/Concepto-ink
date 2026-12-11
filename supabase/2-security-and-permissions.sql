-- Concepto Ink: security rules + table permissions. Run this SECOND.
-- Visitors can only READ public content. Only the people listed in ci_admins can change anything.
-- Bookings are only created/updated by the website's server (never directly by visitors).

alter table ci_admins          enable row level security;
alter table ci_content         enable row level security;
alter table ci_settings        enable row level security;
alter table ci_service_groups  enable row level security;
alter table ci_services        enable row level security;
alter table ci_faqs            enable row level security;
alter table ci_aftercare       enable row level security;
alter table ci_gallery         enable row level security;
alter table ci_bookings        enable row level security;

-- public can read content (only items marked active)
drop policy if exists "ci public read content"  on ci_content;
create policy "ci public read content"  on ci_content  for select using (true);
drop policy if exists "ci public read settings" on ci_settings;
create policy "ci public read settings" on ci_settings for select using (true);
drop policy if exists "ci public read groups"   on ci_service_groups;
create policy "ci public read groups"   on ci_service_groups for select using (active);
drop policy if exists "ci public read services" on ci_services;
create policy "ci public read services" on ci_services for select using (active);
drop policy if exists "ci public read faqs"     on ci_faqs;
create policy "ci public read faqs"     on ci_faqs     for select using (active);
drop policy if exists "ci public read aftercare" on ci_aftercare;
create policy "ci public read aftercare" on ci_aftercare for select using (active);
drop policy if exists "ci public read gallery"  on ci_gallery;
create policy "ci public read gallery"  on ci_gallery  for select using (active);

-- admins can do everything on every table
do $$
declare t text;
begin
  foreach t in array array['ci_admins','ci_content','ci_settings','ci_service_groups','ci_services','ci_faqs','ci_aftercare','ci_gallery','ci_bookings']
  loop
    execute format('drop policy if exists "ci admin all %1$s" on %1$s', t);
    execute format('create policy "ci admin all %1$s" on %1$s for all to authenticated using (ci_is_admin()) with check (ci_is_admin())', t);
  end loop;
end $$;

-- table permissions (newer Supabase projects do not grant these automatically)
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, insert, update, delete on
  ci_admins, ci_content, ci_settings, ci_service_groups, ci_services, ci_faqs, ci_aftercare, ci_gallery, ci_bookings
to authenticated;
grant execute on function ci_is_admin() to anon, authenticated;

grant select on ci_content, ci_settings, ci_service_groups, ci_services, ci_faqs, ci_aftercare, ci_gallery to anon;
