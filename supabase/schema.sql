-- ממלכת הילדים – Supabase schema
-- Run once in Supabase → SQL Editor. Safe to re-run (uses IF NOT EXISTS / OR REPLACE).

create extension if not exists pgcrypto;

-- ───────── Staff & roles ─────────
create table if not exists staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  role text not null check (role in ('admin','cashier')),
  created_at timestamptz not null default now()
);

create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where user_id = auth.uid());
$$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where user_id = auth.uid() and role = 'admin');
$$;

-- ───────── Content ─────────
create table if not exists settings (id int primary key default 1 check (id = 1), data jsonb not null default '{}');
insert into settings (id) values (1) on conflict do nothing;

create table if not exists opening_hours (
  id uuid primary key default gen_random_uuid(),
  day int not null unique check (day between 0 and 6),
  open_time text, close_time text, open_time_2 text, close_time_2 text,
  note text not null default ''
);
insert into opening_hours (day) select g from generate_series(0,6) g on conflict do nothing;

create table if not exists special_hours (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  label text not null default '',
  closed boolean not null default false,
  open_time text, close_time text
);

create table if not exists contact_topics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  recipient_email text not null default '',
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists event_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_description text not null default '',
  includes text not null default '',
  duration text not null default '',
  kids text not null default '',
  price_from numeric,
  image_url text not null default '',
  color text not null default 'magenta',
  active boolean not null default true,
  sort_order int not null default 0
);

create table if not exists pages (
  slug text primary key check (slug in ('afterschool','about')),
  title text not null default '',
  intro text not null default '',
  body text not null default '',
  image_url text not null default '',
  faq jsonb not null default '[]'
);

create table if not exists menu_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order int not null default 0
);

create table if not exists menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references menu_categories(id) on delete set null,
  name text not null,
  description text not null default '',
  price numeric not null default 0,
  image_url text not null default '',
  tags text[] not null default '{}',
  available boolean not null default true,
  sort_order int not null default 0
);

create table if not exists punch_card_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  entries int not null check (entries > 0),
  price numeric not null default 0,
  valid_months int not null default 6,
  active boolean not null default true,
  sort_order int not null default 0
);

-- ───────── Inquiries ─────────
create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  topic_id uuid references contact_topics(id) on delete set null,
  topic_name text not null default '',
  name text not null,
  phone text not null default '',
  email text not null default '',
  message text not null default '',
  event_type text, event_date date, kids_count int, child_age text,
  status text not null default 'new' check (status in ('new','in_progress','closed')),
  internal_note text not null default ''
);

-- ───────── Punch cards ─────────
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,          -- digits only, international: 972501234567
  name text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists punch_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- short code shown under the QR
  customer_id uuid not null references customers(id) on delete cascade,
  type_name text not null,
  total int not null,
  remaining int not null check (remaining >= 0),
  expires_at date,
  created_at timestamptz not null default now()
);

create table if not exists punches (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references punch_cards(id) on delete cascade,
  qty int not null check (qty > 0),
  staff_id uuid references auth.users(id),
  undone boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function my_phone() returns text language sql stable as $$
  select coalesce(auth.jwt() ->> 'phone', '');
$$;

-- Issue a new card to a customer (creates the customer if needed)
create or replace function issue_card(p_phone text, p_name text, p_type uuid)
returns punch_cards language plpgsql security definer set search_path = public as $$
declare t punch_card_types; c customers; card punch_cards; new_code text;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  select * into t from punch_card_types where id = p_type;
  if t.id is null then raise exception 'card type not found'; end if;
  insert into customers (phone, name) values (p_phone, coalesce(p_name,''))
    on conflict (phone) do update set name = case when excluded.name <> '' then excluded.name else customers.name end
    returning * into c;
  loop
    new_code := upper(substr(encode(gen_random_bytes(4),'hex'),1,6));
    exit when not exists (select 1 from punch_cards where code = new_code);
  end loop;
  insert into punch_cards (code, customer_id, type_name, total, remaining, expires_at)
    values (new_code, c.id, t.name, t.entries, t.entries, (now() + make_interval(months => t.valid_months))::date)
    returning * into card;
  return card;
end $$;

-- Punch N entries
create or replace function punch_card(p_card uuid, p_qty int)
returns int language plpgsql security definer set search_path = public as $$
declare card punch_cards;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  select * into card from punch_cards where id = p_card for update;
  if card.id is null then raise exception 'card not found'; end if;
  if card.expires_at is not null and card.expires_at < current_date then raise exception 'card expired'; end if;
  if card.remaining < p_qty then raise exception 'not enough entries'; end if;
  update punch_cards set remaining = remaining - p_qty where id = p_card;
  insert into punches (card_id, qty, staff_id) values (p_card, p_qty, auth.uid());
  return card.remaining - p_qty;
end $$;

-- Undo a punch made in the last 15 minutes
create or replace function undo_punch(p_punch uuid)
returns int language plpgsql security definer set search_path = public as $$
declare p punches; rem int;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  select * into p from punches where id = p_punch for update;
  if p.id is null or p.undone then raise exception 'punch not found'; end if;
  if p.created_at < now() - interval '15 minutes' then raise exception 'too late to undo'; end if;
  update punches set undone = true where id = p_punch;
  update punch_cards set remaining = remaining + p.qty where id = p.card_id returning remaining into rem;
  return rem;
end $$;

-- ───────── Row level security ─────────
do $$ declare t text; begin
  foreach t in array array['settings','opening_hours','special_hours','contact_topics','event_types','pages','menu_categories','menu_items','punch_card_types'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "public read" on %I', t);
    execute format('create policy "public read" on %I for select using (true)', t);
    execute format('drop policy if exists "admin write" on %I', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

alter table staff enable row level security;
drop policy if exists "staff read self" on staff;
create policy "staff read self" on staff for select using (user_id = auth.uid() or is_admin());
drop policy if exists "admin manage staff" on staff;
create policy "admin manage staff" on staff for all using (is_admin()) with check (is_admin());

alter table inquiries enable row level security;
drop policy if exists "anyone can send" on inquiries;
create policy "anyone can send" on inquiries for insert with check (status = 'new' and internal_note = '');
drop policy if exists "staff read" on inquiries;
create policy "staff read" on inquiries for select using (is_staff());
drop policy if exists "staff update" on inquiries;
create policy "staff update" on inquiries for update using (is_staff());
drop policy if exists "admin delete" on inquiries;
create policy "admin delete" on inquiries for delete using (is_admin());

alter table customers enable row level security;
drop policy if exists "own or staff" on customers;
create policy "own or staff" on customers for select using (phone = my_phone() or is_staff());
drop policy if exists "staff write" on customers;
create policy "staff write" on customers for update using (is_staff());

alter table punch_cards enable row level security;
drop policy if exists "own or staff" on punch_cards;
create policy "own or staff" on punch_cards for select using (
  is_staff() or exists (select 1 from customers c where c.id = customer_id and c.phone = my_phone()));
drop policy if exists "admin delete" on punch_cards;
create policy "admin delete" on punch_cards for delete using (is_admin());

alter table punches enable row level security;
drop policy if exists "own or staff" on punches;
create policy "own or staff" on punches for select using (
  is_staff() or exists (select 1 from punch_cards k join customers c on c.id = k.customer_id where k.id = card_id and c.phone = my_phone()));

-- ───────── Storage for images ─────────
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict do nothing;
drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects for all using (bucket_id = 'media' and is_admin()) with check (bucket_id = 'media' and is_admin());
