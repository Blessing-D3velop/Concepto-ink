-- Concepto Ink: database tables. Run this file FIRST (Supabase > SQL Editor > New query > paste > Run).
create extension if not exists pgcrypto;

-- Who is allowed into /admin.html (the login email must also exist under Authentication > Users)
create table if not exists ci_admins (email text primary key);

create or replace function ci_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ci_admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- Text, images and page bodies the owner has changed (key = which field on the website)
create table if not exists ci_content (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

-- Business details: phone, WhatsApp, address, hours, social links, booking fee
create table if not exists ci_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

-- Price-list categories (the cards on Tattoos / Piercings / Beauty) and the items inside them
create table if not exists ci_service_groups (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('tattoo','piercing','beauty')),
  title text not null,
  icon text not null default 'fa-star',
  blurb text not null default '',
  from_text text,
  modal_eyebrow text not null default '',
  modal_title text not null default '',
  modal_accent text not null default '',
  modal_intro text not null default '',
  layout text not null default 'rows' check (layout in ('rows','chips')),
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists ci_services (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references ci_service_groups(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_text text not null default '',
  unit_text text not null default '',
  booking_label text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ci_services_group_idx on ci_services (group_id);

create table if not exists ci_faqs (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('home','tattoo','piercing','beauty')),
  question text not null,
  answer text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists ci_aftercare (
  id uuid primary key default gen_random_uuid(),
  icon text not null default 'fa-star',
  title text not null,
  text text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists ci_gallery (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  category text not null default 'tattoo' check (category in ('tattoo','piercing','beauty')),
  alt text not null default '',
  caption text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Booking requests and their PayFast payment status
create table if not exists ci_bookings (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text,
  service text,
  notes text,
  booking_type text not null default 'tattoo',
  fee numeric(10,2) not null default 200,
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled')),
  pf_payment_id text,
  handled boolean not null default false,
  admin_note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists ci_bookings_created_idx on ci_bookings (created_at desc);
