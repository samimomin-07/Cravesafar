-- ============================================================================
-- CraveSafar — Supabase schema
-- Explore. Stamp. Get rewarded. Launch city: Kurnool.
--
-- HOW TO USE: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. Safe to re-run (seed data uses ON CONFLICT).
--
-- Anti-fraud rules enforced IN THE DATABASE (not just the app screen):
--   1. Only owner/staff accounts of a venue can create stamps.
--   2. Bill amount must be ABOVE the venue's minimum (default ₹500).
--   3. One stamp per customer per venue per day (unique constraint).
--   4. Reward redemption requires a signed-in (OTP-verified) customer.
--   5. Row-level security: customers see only their own stamps,
--      owners see only their own venue's data.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
-- One row per customer/owner. Created automatically on phone-OTP signup.
create table if not exists public.profiles (
  id uuid primary key,
  mobile text unique not null,
  name text,
  notification_token text,
  location_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ venues
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('cafe', 'restaurant', 'dessert')),
  area text,
  address text,
  lat double precision,
  lng double precision,
  timings text,
  photo_url text,
  menu_highlights text,
  rating numeric(2,1),
  rating_count int,
  trail text,
  -- launch_target = on the map, owner permission pending
  -- partner       = owner agreed, stamping enabled
  -- paused        = temporarily hidden from stamping
  status text not null default 'launch_target'
    check (status in ('launch_target', 'partner', 'paused')),
  min_bill_amount int not null default 500 check (min_bill_amount >= 0),
  owner_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ owners
-- Who may stamp / manage a venue. role: 'owner' (full) or 'staff' (stamp only).
create table if not exists public.owners (
  venue_id uuid not null references public.venues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (venue_id, user_id)
);

-- ----------------------------------------------------------------- rewards
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  stamps_required int not null check (stamps_required in (5, 10)),
  title text not null,
  active boolean not null default true,
  unique (venue_id, stamps_required)
);

-- ------------------------------------------------------------------ stamps
create table if not exists public.stamps (
  id uuid primary key default gen_random_uuid(),
  -- Customer identified by mobile (owner types it at billing). user_id is
  -- linked when that mobile has a CraveSafar account.
  customer_mobile text not null check (customer_mobile ~ '^[6-9][0-9]{9}$'),
  user_id uuid references public.profiles(id),
  venue_id uuid not null references public.venues(id) on delete cascade,
  bill_amount int not null check (bill_amount > 0),
  stamp_day date not null default current_date,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  -- RULE: one stamp per customer per venue per day.
  unique (customer_mobile, venue_id, stamp_day)
);
create index if not exists stamps_venue_day_idx on public.stamps (venue_id, stamp_day);
create index if not exists stamps_mobile_idx on public.stamps (customer_mobile);

-- ------------------------------------------------------------- redemptions
create table if not exists public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  customer_mobile text not null,
  venue_id uuid not null references public.venues(id) on delete cascade,
  reward_id uuid references public.rewards(id),
  level int not null check (level in (5, 10)),
  reward_title text not null,
  status text not null default 'redeemed' check (status in ('redeemed', 'cancelled')),
  otp_verified_at timestamptz not null default now(),
  redeemed_at timestamptz not null default now(),
  unique (customer_mobile, venue_id, level)
);

-- ------------------------------------------------------------- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  venue_id uuid references public.venues(id) on delete set null,
  type text not null check (type in ('stamp', 'reward', 'we_miss_you')),
  sent_at timestamptz not null default now(),
  opened_at timestamptz
);

-- ---------------------------------------------------------------- audit log
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  venue_id uuid references public.venues(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Helper functions
-- ============================================================================

-- Is the signed-in user owner/staff of this venue?
create or replace function public.is_venue_staff(p_venue_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.owners
    where venue_id = p_venue_id and user_id = auth.uid()
  );
$$;

-- Is the signed-in user the OWNER (not just staff) of this venue?
create or replace function public.is_venue_owner(p_venue_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.owners
    where venue_id = p_venue_id and user_id = auth.uid() and role = 'owner'
  );
$$;

-- Signed-in customer's 10-digit mobile (Supabase stores phone as +91XXXXXXXXXX).
create or replace function public.my_mobile()
returns text
language sql stable
as $$
  select regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '^\+?91', '');
$$;

-- Auto-create a profile when a user signs up with phone OTP.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, mobile)
  values (new.id, regexp_replace(coalesce(new.phone, ''), '^\+?91', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- give_stamp(): the ONLY way stamps are created in live mode.
-- Called by the owner/staff app at billing. Returns customer's new count.
-- ============================================================================
create or replace function public.give_stamp(
  p_customer_mobile text,
  p_venue_id uuid,
  p_bill_amount int
)
returns int
language plpgsql security definer set search_path = public
as $$
declare
  v_venue public.venues%rowtype;
  v_customer_id uuid;
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in as venue staff to give a stamp.';
  end if;
  if p_customer_mobile !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit mobile number.';
  end if;
  if not public.is_venue_staff(p_venue_id) then
    raise exception 'Only this venue''s owner/staff can give stamps here.';
  end if;

  select * into v_venue from public.venues where id = p_venue_id;
  if not found then
    raise exception 'Venue not found.';
  end if;
  if v_venue.status <> 'partner' then
    raise exception '% is not a CraveSafar partner yet (status: %).', v_venue.name, v_venue.status;
  end if;
  -- RULE: stamp only when bill is ABOVE the venue minimum (default ₹500).
  if p_bill_amount <= v_venue.min_bill_amount then
    raise exception 'NO STAMP! Bill must be above ₹% at %.', v_venue.min_bill_amount, v_venue.name;
  end if;

  select id into v_customer_id from public.profiles where mobile = p_customer_mobile;

  -- The unique constraint enforces one stamp per customer per venue per day.
  insert into public.stamps (customer_mobile, user_id, venue_id, bill_amount, created_by)
  values (p_customer_mobile, v_customer_id, p_venue_id, p_bill_amount, auth.uid());

  insert into public.audit_log (actor_id, action, venue_id, details)
  values (auth.uid(), 'stamp_given', p_venue_id,
          jsonb_build_object('customer_mobile', p_customer_mobile, 'bill_amount', p_bill_amount));

  select count(*) into v_count
  from public.stamps
  where customer_mobile = p_customer_mobile and venue_id = p_venue_id;

  return least(v_count, 10);
exception
  when unique_violation then
    raise exception 'Already stamped today — one stamp per day per place.';
end;
$$;

-- ============================================================================
-- redeem_reward(): called by the customer AFTER OTP verification in the app
-- (signInWithOtp + verifyOtp). Checks the stamp count in the database.
-- ============================================================================
create or replace function public.redeem_reward(p_venue_id uuid, p_level int)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_mobile text := public.my_mobile();
  v_count int;
  v_reward public.rewards%rowtype;
begin
  if auth.uid() is null or v_mobile = '' then
    raise exception 'Sign in with mobile OTP to redeem a reward.';
  end if;
  if p_level not in (5, 10) then
    raise exception 'Reward level must be 5 or 10.';
  end if;

  select count(*) into v_count
  from public.stamps
  where customer_mobile = v_mobile and venue_id = p_venue_id;

  if v_count < p_level then
    raise exception 'You have % stamps here — % needed for this reward.', v_count, p_level;
  end if;

  select * into v_reward
  from public.rewards
  where venue_id = p_venue_id and stamps_required = p_level and active;
  if not found then
    raise exception 'This reward is not active. Ask the owner.';
  end if;

  insert into public.redemptions
    (user_id, customer_mobile, venue_id, reward_id, level, reward_title)
  values (auth.uid(), v_mobile, p_venue_id, v_reward.id, p_level, v_reward.title);

  insert into public.audit_log (actor_id, action, venue_id, details)
  values (auth.uid(), 'reward_redeemed', p_venue_id,
          jsonb_build_object('level', p_level, 'reward', v_reward.title));

  return v_reward.title;
exception
  when unique_violation then
    raise exception 'This reward was already redeemed.';
end;
$$;

-- ============================================================================
-- Row-level security
-- ============================================================================
alter table public.profiles      enable row level security;
alter table public.venues        enable row level security;
alter table public.owners        enable row level security;
alter table public.rewards       enable row level security;
alter table public.stamps        enable row level security;
alter table public.redemptions   enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log     enable row level security;

-- profiles: you can see/edit only yourself.
drop policy if exists "profiles: own row" on public.profiles;
create policy "profiles: own row" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- venues: public map (anyone can browse); only the owner can edit theirs.
-- (Insert/delete of venues is admin-only via the Supabase dashboard.)
drop policy if exists "venues: public read" on public.venues;
create policy "venues: public read" on public.venues for select using (true);
drop policy if exists "venues: owner update" on public.venues;
create policy "venues: owner update" on public.venues
  for update using (public.is_venue_owner(id)) with check (public.is_venue_owner(id));

-- owners: see your own memberships; venue owner manages staff list.
drop policy if exists "owners: read own or venue" on public.owners;
create policy "owners: read own or venue" on public.owners
  for select using (user_id = auth.uid() or public.is_venue_owner(venue_id));
drop policy if exists "owners: owner manages" on public.owners;
create policy "owners: owner manages" on public.owners
  for all using (public.is_venue_owner(venue_id))
  with check (public.is_venue_owner(venue_id));

-- rewards: public read; owner edits their venue's rewards.
drop policy if exists "rewards: public read" on public.rewards;
create policy "rewards: public read" on public.rewards for select using (true);
drop policy if exists "rewards: owner write" on public.rewards;
create policy "rewards: owner write" on public.rewards
  for all using (public.is_venue_owner(venue_id))
  with check (public.is_venue_owner(venue_id));

-- stamps: customer sees own; venue staff see their venue's.
-- Direct inserts (if ever used) must be by venue staff AND above min bill;
-- the app normally goes through give_stamp() which checks everything again.
drop policy if exists "stamps: read own or venue" on public.stamps;
create policy "stamps: read own or venue" on public.stamps
  for select using (
    user_id = auth.uid()
    or customer_mobile = public.my_mobile()
    or public.is_venue_staff(venue_id)
  );
drop policy if exists "stamps: staff insert above min bill" on public.stamps;
create policy "stamps: staff insert above min bill" on public.stamps
  for insert with check (
    created_by = auth.uid()
    and public.is_venue_staff(venue_id)
    and bill_amount > (select min_bill_amount from public.venues where id = venue_id)
  );

-- redemptions: customer sees own; venue staff see their venue's.
drop policy if exists "redemptions: read own or venue" on public.redemptions;
create policy "redemptions: read own or venue" on public.redemptions
  for select using (user_id = auth.uid() or public.is_venue_staff(venue_id));
drop policy if exists "redemptions: insert own" on public.redemptions;
create policy "redemptions: insert own" on public.redemptions
  for insert with check (user_id = auth.uid() and customer_mobile = public.my_mobile());

-- notifications: only yours.
drop policy if exists "notifications: own" on public.notifications;
create policy "notifications: own" on public.notifications
  for select using (user_id = auth.uid());
drop policy if exists "notifications: mark opened" on public.notifications;
create policy "notifications: mark opened" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit log: venue staff can review their venue's trail.
drop policy if exists "audit: venue staff read" on public.audit_log;
create policy "audit: venue staff read" on public.audit_log
  for select using (public.is_venue_staff(venue_id));

-- ============================================================================
-- Seed: 13 Kurnool launch targets + suggested rewards.
-- Status stays 'launch_target' until each owner gives permission;
-- then flip to 'partner' and add the owner to public.owners.
-- Ratings only where verified (Foresta 4.9, Idee Fixe 4.8, OTG 4.6).
-- ============================================================================
insert into public.venues (slug, name, category, area, address, timings, menu_highlights, rating, rating_count, trail, min_bill_amount)
values
  ('foresta','Foresta','cafe','Bangarpet Road','Ground Floor, Medum Prabhas Plaza, Bangarpet Rd, opp. Sri Rama Theatre, Kurnool 518004',null,'Multicuisine restaurant & cafe · North Indian · cafe-style seating',4.9,15,null,500),
  ('forza-cafe','Forza Cafe','cafe','SV Complex','SV Complex, Kurnool 518004','11 AM – 11 PM','Coffee shop · pizza, burgers, pasta, desserts',null,null,null,500),
  ('mamas-cafe','Mama''s Cafe','cafe','Bellary Chowrasta','Hotel Radhakrishna, Bellary Chowrasta Rd, opp. Bajaj Showroom, beside 4th Town Police Station, Kurnool 518003','4 AM – 11:30 PM','Cafe & coffee shop · early-morning chai runs',null,null,null,500),
  ('chai-adda','Chai Adda','cafe','Pump House Road','Shop No. 4, Haniman Complex, Illugu Nagar, Pump House Rd, near Auto Stand, Kurnool 518003','6 AM – 10 PM','Chai adda · the neighbourhood hangout',null,null,null,500),
  ('saba-cafe','Saba Cafe','cafe','Risaldar Masjid Road','Risaldar Masjid Rd, opp. Mourya Hotel, Kurnool 518004','9:30 AM – 10 PM','Cafe & coffee shop',null,null,null,500),
  ('rajavilas','Rajavilas Restaurant','restaurant','Raj Vihar Road','Raj Vihar Road, near Zilla Parishad Rajavihar Complex, Kurnool 518004',null,'Telugu & Andhra cuisine · long-established local favourite',null,null,null,500),
  ('ajwa','Ajwa Restaurant','restaurant','Railway Station Road','Railway Station Rd, Pumphouse Circle, Ashok Nagar, Kurnool 518005',null,'Andhra fare & biryani',null,null,null,500),
  ('madhu-family','Madhu Family Restaurant','restaurant','Bellary Road','Opp. Vidyut Bhavan, Bellary Rd, Kurnool 518003',null,'Family dining · generous portions',null,null,null,500),
  ('polar-bear','Polar Bear','dessert','Nandyal Checkpost','SP Sadan Complex, Nandyal Checkpost, Engineers Colony-2, Krishna Nagar, Kurnool 518002','11 AM – 12 AM','The Ice Cream Sundae Zone · sundaes, shakes, desserts',null,null,null,500),
  ('g-creamery-pizzeria','G Creamery & Pizzeria','restaurant','Venkataramana Colony','H.N Plaza, Main Road, near AP Tourism Building, Venkataramana Colony, Ashok Nagar, Kurnool','11 AM – 11 PM','Pizza, burgers, desserts, momos',null,null,null,500),
  ('idee-fixe','Idee Fixe Kaffee Haus','cafe','NH-44, Dinnedevarapadu','NH 44, Hyderabad–Bengaluru Highway, beside On The Go Food Vibes, Dinnedevarapadu, Kurnool 518003','8 AM – 11 PM','Specialty coffee · pour-over · brownies',4.8,530,'NH-44 Food Trail',500),
  ('otg','OTG — On The Go Food Vibes','restaurant','NH-44, Dinnedevarapadu','NH 44, Hyderabad–Bengaluru Highway, Dinnedevarapadu, Kurnool 518003','7 AM – 11 PM','Biryani, Mughlai, North Indian & South Indian breakfast',4.6,5422,'NH-44 Food Trail',500),
  ('pista-house','Pista House Kurnool','restaurant','NH-44, Dinnedevarapadu','NH 44, Hyderabad–Bengaluru Highway, Dinnedevarapadu, Kurnool 518002','6 AM – 12:30 AM','Hyderabadi biryani, kebabs, haleem, bakery & zafrani chai cafe',null,null,'NH-44 Food Trail',500)
on conflict (slug) do update set
  name = excluded.name, category = excluded.category, area = excluded.area,
  address = excluded.address, timings = excluded.timings,
  menu_highlights = excluded.menu_highlights, rating = excluded.rating,
  rating_count = excluded.rating_count, trail = excluded.trail;

insert into public.rewards (venue_id, stamps_required, title)
select v.id, r.stamps_required, r.title
from public.venues v
join (values
  ('foresta',5,'10% off your bill'), ('foresta',10,'Free dessert'),
  ('forza-cafe',5,'Free water bottle'), ('forza-cafe',10,'Free ice cream'),
  ('mamas-cafe',5,'Free chai/coffee upgrade'), ('mamas-cafe',10,'Free ice cream'),
  ('chai-adda',5,'Free chai'), ('chai-adda',10,'Free snacks'),
  ('saba-cafe',5,'10% off your bill'), ('saba-cafe',10,'Free ice cream'),
  ('rajavilas',5,'10% off your bill'), ('rajavilas',10,'Free dessert'),
  ('ajwa',5,'Free water bottle'), ('ajwa',10,'Free ice cream'),
  ('madhu-family',5,'10% off your bill'), ('madhu-family',10,'Free dessert'),
  ('polar-bear',5,'Free scoop upgrade'), ('polar-bear',10,'Free sundae'),
  ('g-creamery-pizzeria',5,'10% off your bill'), ('g-creamery-pizzeria',10,'Free ice cream'),
  ('idee-fixe',5,'Free coffee upgrade'), ('idee-fixe',10,'Free brownie'),
  ('otg',5,'10% off your bill'), ('otg',10,'Free dessert'),
  ('pista-house',5,'Free zafrani chai'), ('pista-house',10,'10% off your bill')
) as r(slug, stamps_required, title) on r.slug = v.slug
on conflict (venue_id, stamps_required) do update set title = excluded.title;

-- ============================================================================
-- ONBOARDING AN OWNER (run manually after an owner says yes):
--   1. Owner signs in to CraveSafar once with mobile OTP (creates profile).
--   2. Find their profile id:  select id, mobile from public.profiles;
--   3. Make them owner + flip venue to partner:
--        insert into public.owners (venue_id, user_id, role)
--        select id, '<owner-profile-uuid>', 'owner'
--        from public.venues where slug = 'foresta';
--        update public.venues set status = 'partner',
--               owner_id = '<owner-profile-uuid>' where slug = 'foresta';
-- ============================================================================
