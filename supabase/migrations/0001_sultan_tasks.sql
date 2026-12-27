create extension if not exists pgcrypto;

create table if not exists public.sultan_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 2 and 240),
  owner text not null default 'سلطان',
  priority text not null default 'عادية' check (priority in ('منخفضة','عادية','مرتفعة','عاجلة')),
  status text not null default 'جديدة' check (status in ('جديدة','قيد التنفيذ','بانتظار المراجعة','مكتملة','متوقفة')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sultan_tasks enable row level security;
revoke all on table public.sultan_tasks from anon, authenticated;
grant all on table public.sultan_tasks to service_role;

create index if not exists sultan_tasks_created_at_idx on public.sultan_tasks (created_at desc);
