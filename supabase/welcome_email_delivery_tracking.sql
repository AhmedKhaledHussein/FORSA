create table if not exists public.welcome_email_deliveries (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (length(email) <= 320),
  locale text not null check (locale in ('ar','en')),
  status text not null default 'sending' check (status in ('sending','sent','failed')),
  provider_message_id text,
  sent_at timestamptz,
  last_error text check (last_error is null or length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.welcome_email_deliveries enable row level security;
revoke all on table public.welcome_email_deliveries from anon, authenticated;
grant all on table public.welcome_email_deliveries to service_role;
comment on table public.welcome_email_deliveries is 'Idempotency and delivery audit for FORSA transactional welcome emails. Service-role access only.';
