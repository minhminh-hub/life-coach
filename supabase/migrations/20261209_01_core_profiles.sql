-- Lõi dùng chung: hồ sơ người dùng trong gia đình. (Đã áp dụng lên project Supabase "english-coach")
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text not null unique,
  track_preference text not null check (track_preference in ('coffee','yoga','life')),
  accent_preference text not null default 'en-AU' check (accent_preference in ('en-GB','en-AU')),
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "profiles_read" on public.profiles for select to anon, authenticated using (true);
grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;

insert into public.profiles (display_name, track_preference, accent_preference) values
  ('Minh (Coffee Pro)','coffee','en-AU'),
  ('Nhung (Yoga Coach)','yoga','en-GB')
on conflict (display_name) do nothing;
