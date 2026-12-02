-- ============================================================================
-- Digital Gramam (ഡിജിറ്റൽ ഗ്രാമം) — Franchise & B2B Partner Network Schema
-- Supabase PostgreSQL Migration + Row Level Security (RLS) + Atomic RPCs
-- ============================================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Approved Franchise Branches
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  branch_code text not null unique,
  branch_name text not null,
  district text not null,
  location text not null,
  address text not null,
  phone text not null,
  wallet_balance numeric(12, 2) not null default 0.00 check (wallet_balance >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_branches_district on public.branches(district);
create index if not exists idx_branches_owner_id on public.branches(owner_id);
create index if not exists idx_branches_is_active on public.branches(is_active);

-- 1.2 User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('admin', 'partner', 'customer')),
  branch_id uuid references public.branches(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_branch_id on public.profiles(branch_id);

-- 1.3 Franchise Applications (Public Inquiries)
create table if not exists public.franchise_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_name text not null,
  phone text not null,
  whatsapp text not null,
  district text not null,
  location_city text not null,
  plan_selected text not null check (
    plan_selected in (
      'Basic Partner Plan - ₹6999',
      'Complete Startup Plan - ₹14999'
    )
  ),
  has_shop boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_franchise_applications_status on public.franchise_applications(status);
create index if not exists idx_franchise_applications_district on public.franchise_applications(district);

-- 1.4 B2B Wholesale Print & Service Orders (Partner -> Edakkalathur HQ)
create table if not exists public.b2b_orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  service_type text not null check (
    service_type in (
      'PVC ID Card',
      'School ID Card',
      'Rubber Stamp',
      'Bulk DTP/Print',
      'PAN Coupon Topup'
    )
  ),
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  design_file_url text,
  notes text,
  status text not null default 'pending' check (
    status in ('pending', 'printing', 'dispatched', 'delivered')
  ),
  courier_tracking text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_b2b_orders_branch_id on public.b2b_orders(branch_id);
create index if not exists idx_b2b_orders_status on public.b2b_orders(status);
create index if not exists idx_b2b_orders_created_at on public.b2b_orders(created_at desc);

-- 1.5 Partner Wallet Transactions (Recharges & Order Deductions)
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  type text not null check (type in ('credit', 'debit')),
  amount numeric(12, 2) not null check (amount > 0),
  description text not null,
  reference_id text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_tx_branch_id on public.wallet_transactions(branch_id);
create index if not exists idx_wallet_tx_status on public.wallet_transactions(status);
create index if not exists idx_wallet_tx_created_at on public.wallet_transactions(created_at desc);

-- ============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Safe role helpers (SECURITY DEFINER avoids infinite RLS recursion on profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_partner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('partner', 'admin')
  );
$$;

create or replace function public.current_user_branch_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select branch_id from public.profiles where id = auth.uid()),
    (select id from public.branches where owner_id = auth.uid() limit 1)
  );
$$;

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_b2b_orders_updated_at on public.b2b_orders;
create trigger trg_b2b_orders_updated_at
  before update on public.b2b_orders
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 3. ATOMIC RPC FUNCTIONS (WALLET & ORDER SAFETY)
-- ============================================================================

-- 3.1 Partner places a B2B order (verifies ownership, deducts wallet, logs debit, creates order atomically)
create or replace function public.place_b2b_order(
  p_branch_id uuid,
  p_service_type text,
  p_quantity integer,
  p_unit_price numeric,
  p_design_file_url text default null,
  p_notes text default null
)
returns public.b2b_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches%rowtype;
  v_total numeric(12, 2);
  v_order public.b2b_orders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_quantity <= 0 or p_unit_price < 0 then
    raise exception 'Invalid quantity or unit price';
  end if;

  -- Lock branch row for safe balance deduction
  select * into v_branch
  from public.branches
  where id = p_branch_id
  for update;

  if not found then
    raise exception 'Branch not found';
  end if;

  if not public.is_admin() and v_branch.owner_id is distinct from auth.uid() and public.current_user_branch_id() is distinct from p_branch_id then
    raise exception 'Not authorized to place orders for this branch';
  end if;

  if not v_branch.is_active then
    raise exception 'Branch is currently inactive';
  end if;

  v_total := round((p_quantity * p_unit_price)::numeric, 2);

  if v_branch.wallet_balance < v_total then
    raise exception 'Insufficient wallet balance. Required: ₹%, Available: ₹%', v_total, v_branch.wallet_balance;
  end if;

  -- Deduct balance
  update public.branches
  set wallet_balance = wallet_balance - v_total
  where id = p_branch_id;

  -- Create B2B order
  insert into public.b2b_orders (
    branch_id, service_type, quantity, unit_price, total_amount, design_file_url, notes, status
  )
  values (
    p_branch_id, p_service_type, p_quantity, p_unit_price, v_total, p_design_file_url, p_notes, 'pending'
  )
  returning * into v_order;

  -- Record debit transaction
  insert into public.wallet_transactions (
    branch_id, type, amount, description, reference_id, status
  )
  values (
    p_branch_id,
    'debit',
    v_total,
    format('B2B Order: %s x %s', p_service_type, p_quantity),
    v_order.id::text,
    'approved'
  );

  return v_order;
end;
$$;

-- 3.2 Partner submits a wallet recharge request (pending admin approval)
create or replace function public.request_wallet_recharge(
  p_branch_id uuid,
  p_amount numeric,
  p_utr_reference text,
  p_description text default 'UPI Wallet Recharge Request'
)
returns public.wallet_transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.wallet_transactions%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_amount <= 0 then
    raise exception 'Recharge amount must be greater than zero';
  end if;

  if not public.is_admin() and public.current_user_branch_id() is distinct from p_branch_id then
    raise exception 'Not authorized for this branch';
  end if;

  insert into public.wallet_transactions (
    branch_id, type, amount, description, reference_id, status
  )
  values (
    p_branch_id,
    'credit',
    round(p_amount::numeric, 2),
    coalesce(nullif(trim(p_description), ''), 'UPI Wallet Recharge Request'),
    trim(p_utr_reference),
    'pending'
  )
  returning * into v_tx;

  return v_tx;
end;
$$;

-- 3.3 Admin approves a pending wallet recharge & credits branch wallet atomically
create or replace function public.approve_wallet_recharge(p_transaction_id uuid)
returns public.wallet_transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.wallet_transactions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  select * into v_tx
  from public.wallet_transactions
  where id = p_transaction_id
  for update;

  if not found then
    raise exception 'Transaction not found';
  end if;

  if v_tx.type <> 'credit' or v_tx.status <> 'pending' then
    raise exception 'Only pending credit requests can be approved';
  end if;

  update public.wallet_transactions
  set status = 'approved'
  where id = p_transaction_id
  returning * into v_tx;

  update public.branches
  set wallet_balance = wallet_balance + v_tx.amount
  where id = v_tx.branch_id;

  return v_tx;
end;
$$;

-- 3.4 Admin rejects a pending wallet recharge
create or replace function public.reject_wallet_recharge(p_transaction_id uuid)
returns public.wallet_transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.wallet_transactions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  update public.wallet_transactions
  set status = 'rejected'
  where id = p_transaction_id and status = 'pending' and type = 'credit'
  returning * into v_tx;

  if not found then
    raise exception 'Pending recharge request not found';
  end if;

  return v_tx;
end;
$$;

-- 3.5 Admin approves a franchise application & converts it into an active branch
create or replace function public.approve_franchise_application(
  p_application_id uuid,
  p_branch_code text,
  p_branch_name text,
  p_address text,
  p_owner_email text default null
)
returns public.branches
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app public.franchise_applications%rowtype;
  v_owner_id uuid;
  v_bonus numeric(12, 2) := 0.00;
  v_branch public.branches%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  select * into v_app
  from public.franchise_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Franchise application not found';
  end if;

  -- Optional: link existing auth user by email
  if p_owner_email is not null and trim(p_owner_email) <> '' then
    select id into v_owner_id
    from auth.users
    where lower(email) = lower(trim(p_owner_email))
    limit 1;
  end if;

  -- Complete Startup Plan includes ₹1,000 free wallet credit
  if v_app.plan_selected = 'Complete Startup Plan - ₹14999' then
    v_bonus := 1000.00;
  end if;

  insert into public.branches (
    owner_id, branch_code, branch_name, district, location, address, phone, wallet_balance, is_active
  )
  values (
    v_owner_id,
    upper(trim(p_branch_code)),
    trim(p_branch_name),
    v_app.district,
    v_app.location_city,
    coalesce(nullif(trim(p_address), ''), v_app.location_city || ', ' || v_app.district || ', Kerala'),
    v_app.phone,
    v_bonus,
    true
  )
  returning * into v_branch;

  -- Record startup bonus credit if applicable
  if v_bonus > 0 then
    insert into public.wallet_transactions (
      branch_id, type, amount, description, reference_id, status
    )
    values (
      v_branch.id,
      'credit',
      v_bonus,
      'Welcome Wallet Credit (Complete Startup Plan - ₹14999)',
      'STARTUP-BONUS-' || v_branch.branch_code,
      'approved'
    );
  end if;

  -- Upgrade user profile to partner role if matched
  if v_owner_id is not null then
    update public.profiles
    set role = 'partner', branch_id = v_branch.id
    where id = v_owner_id and role <> 'admin';
  end if;

  -- Mark application approved
  update public.franchise_applications
  set status = 'approved'
  where id = p_application_id;

  return v_branch;
end;
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.franchise_applications enable row level security;
alter table public.branches enable row level security;
alter table public.b2b_orders enable row level security;
alter table public.wallet_transactions enable row level security;

-- 4.1 PROFILES POLICIES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own non-privileged profile fields" on public.profiles;
create policy "Users can update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
      and branch_id is not distinct from (select p.branch_id from public.profiles p where p.id = auth.uid())
    )
  );

-- 4.2 FRANCHISE APPLICATIONS POLICIES
drop policy if exists "Anyone can submit franchise application" on public.franchise_applications;
create policy "Anyone can submit franchise application"
  on public.franchise_applications for insert
  to anon, authenticated
  with check (status = 'pending');

drop policy if exists "Admins can view and manage franchise applications" on public.franchise_applications;
create policy "Admins can view and manage franchise applications"
  on public.franchise_applications for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4.3 BRANCHES POLICIES
drop policy if exists "Public can view active branches" on public.branches;
create policy "Public can view active branches"
  on public.branches for select
  to anon, authenticated
  using (is_active = true or owner_id = auth.uid() or id = public.current_user_branch_id() or public.is_admin());

drop policy if exists "Admins can insert and manage branches" on public.branches;
create policy "Admins can insert and manage branches"
  on public.branches for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4.4 B2B ORDERS POLICIES
drop policy if exists "Partners view own branch orders and admins view all" on public.b2b_orders;
create policy "Partners view own branch orders and admins view all"
  on public.b2b_orders for select
  using (
    public.is_admin()
    or branch_id = public.current_user_branch_id()
  );

drop policy if exists "Partners can insert own branch orders" on public.b2b_orders;
create policy "Partners can insert own branch orders"
  on public.b2b_orders for insert
  with check (
    public.is_admin()
    or (public.is_partner() and branch_id = public.current_user_branch_id())
  );

drop policy if exists "Admins can update B2B orders" on public.b2b_orders;
create policy "Admins can update B2B orders"
  on public.b2b_orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- 4.5 WALLET TRANSACTIONS POLICIES
drop policy if exists "Partners view own wallet transactions and admins view all" on public.wallet_transactions;
create policy "Partners view own wallet transactions and admins view all"
  on public.wallet_transactions for select
  using (
    public.is_admin()
    or branch_id = public.current_user_branch_id()
  );

drop policy if exists "Partners can request pending credit recharge" on public.wallet_transactions;
create policy "Partners can request pending credit recharge"
  on public.wallet_transactions for insert
  with check (
    public.is_admin()
    or (
      public.is_partner()
      and branch_id = public.current_user_branch_id()
      and type = 'credit'
      and status = 'pending'
    )
  );

drop policy if exists "Admins can manage all wallet transactions" on public.wallet_transactions;
create policy "Admins can manage all wallet transactions"
  on public.wallet_transactions for update
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKET FOR B2B DESIGNS (b2b-designs)
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('b2b-designs', 'b2b-designs', true)
on conflict (id) do nothing;

drop policy if exists "Partners and admins can upload B2B designs" on storage.objects;
create policy "Partners and admins can upload B2B designs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'b2b-designs'
    and public.is_partner()
  );

drop policy if exists "Authenticated users can read B2B designs" on storage.objects;
create policy "Authenticated users can read B2B designs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'b2b-designs');

drop policy if exists "Admins can delete B2B designs" on storage.objects;
create policy "Admins can delete B2B designs"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'b2b-designs' and public.is_admin());

-- ============================================================================
-- 6. SEED DATA (EDAKKALATHUR HQ BRANCH)
-- ============================================================================

insert into public.branches (
  branch_code,
  branch_name,
  district,
  location,
  address,
  phone,
  wallet_balance,
  is_active
)
values (
  'DG-TSR-01',
  'Digital Gramam CSC - Edakkalathur HQ',
  'Thrissur',
  'Edakkalathur',
  'Digital Gramam CSC, Edakkalathur, PO Edakkalathur, Thrissur, Kerala - 680552',
  '04872083582',
  0.00,
  true
)
on conflict (branch_code) do nothing;
