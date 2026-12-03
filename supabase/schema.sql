-- BillCheck — โครงสร้างฐานข้อมูล Supabase
-- วิธีใช้: Supabase Dashboard → SQL Editor → New query → วางไฟล์นี้ทั้งหมด → Run

create extension if not exists pgcrypto;

-- ลูกค้า (1 เบอร์ = 1 คน)
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text not null default '',
  created_at timestamptz not null default now(),
  constraint customers_phone_format check (phone ~ '^0[0-9]{9}$')
);

-- บิลรายเดือนของลูกค้า
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  period date not null,
  amount numeric(12, 2) not null check (amount >= 0),
  due_date date not null,
  paid boolean not null default false,
  paid_at date,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint bills_period_first_day check (extract(day from period) = 1),
  constraint bills_customer_period_key unique (customer_id, period)
);

create index if not exists bills_customer_idx on public.bills (customer_id);
create index if not exists bills_due_idx on public.bills (due_date);

-- ความปลอดภัยระดับแถว (RLS)
alter table public.customers enable row level security;
alter table public.bills enable row level security;

-- ผู้ใช้ทั่วไป (anon) ห้ามอ่านตารางตรง ๆ ต้องผ่านฟังก์ชัน lookup_bills เท่านั้น
revoke all on table public.customers from anon;
revoke all on table public.bills from anon;
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.bills to authenticated;

-- แอดมินที่ล็อกอินแล้ว (authenticated) จัดการข้อมูลได้ทั้งหมด
drop policy if exists "admin read customers" on public.customers;
drop policy if exists "admin insert customers" on public.customers;
drop policy if exists "admin update customers" on public.customers;
drop policy if exists "admin delete customers" on public.customers;
create policy "admin read customers" on public.customers
  for select to authenticated using (true);
create policy "admin insert customers" on public.customers
  for insert to authenticated with check (true);
create policy "admin update customers" on public.customers
  for update to authenticated using (true) with check (true);
create policy "admin delete customers" on public.customers
  for delete to authenticated using (true);

drop policy if exists "admin read bills" on public.bills;
drop policy if exists "admin insert bills" on public.bills;
drop policy if exists "admin update bills" on public.bills;
drop policy if exists "admin delete bills" on public.bills;
create policy "admin read bills" on public.bills
  for select to authenticated using (true);
create policy "admin insert bills" on public.bills
  for insert to authenticated with check (true);
create policy "admin update bills" on public.bills
  for update to authenticated using (true) with check (true);
create policy "admin delete bills" on public.bills
  for delete to authenticated using (true);

-- ฟังก์ชันสำหรับหน้า public: ค้นหาบิลจากเบอร์โทรแบบตรงตัว
-- คืนค่า null ถ้าไม่พบเบอร์, คืน { customer, bills } ถ้าพบ
create or replace function public.lookup_bills(p_phone text)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'customer', jsonb_build_object('phone', c.phone, 'name', c.name),
    'bills', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id,
        'period', b.period,
        'amount', b.amount,
        'due_date', b.due_date,
        'paid', b.paid,
        'paid_at', b.paid_at,
        'note', b.note
      ) order by b.period desc)
      from public.bills b
      where b.customer_id = c.id
    ), '[]'::jsonb)
  )
  from public.customers c
  where c.phone = p_phone
  limit 1;
$$;

revoke all on function public.lookup_bills(text) from public;
grant execute on function public.lookup_bills(text) to anon, authenticated;
