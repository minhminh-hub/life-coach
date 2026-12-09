-- Module English: mọi bảng có tiền tố en_. (Đã áp dụng; trên DB thật được tạo rồi đổi tên từ lessons/chunks/user_progress.)
create table if not exists public.en_lessons (
  id text primary key,
  track text not null check (track in ('coffee','yoga','life')),
  role text not null,
  level text not null,
  accent_focus text not null default 'en-AU',
  title_vi text not null,
  context text not null,
  dialogue jsonb not null,
  us_comparison text,
  audio_url text,
  created_at timestamptz default now()
);
create table if not exists public.en_chunks (
  id uuid primary key default gen_random_uuid(),
  lesson_id text references public.en_lessons(id) on delete cascade,
  phrase text not null,
  meaning_vi text not null,
  native_tip text,
  audio_uk_url text,
  audio_au_url text,
  unique (lesson_id, phrase)
);
create table if not exists public.en_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  chunk_id uuid references public.en_chunks(id) on delete cascade,
  ease_factor real default 2.5,
  interval_days int default 1,
  repetitions int default 0,
  next_review_at timestamptz default now(),
  last_score int,
  unique (profile_id, chunk_id)
);
create index if not exists en_chunks_lesson_idx on public.en_chunks(lesson_id);
create index if not exists en_progress_profile_idx on public.en_progress(profile_id, next_review_at);

alter table public.en_lessons enable row level security;
alter table public.en_chunks enable row level security;
alter table public.en_progress enable row level security;
create policy "en_lessons_read" on public.en_lessons for select to anon, authenticated using (true);
create policy "en_chunks_read" on public.en_chunks for select to anon, authenticated using (true);
create policy "en_progress_read" on public.en_progress for select to anon, authenticated using (true);
create policy "en_progress_insert" on public.en_progress for insert to anon, authenticated with check (true);
create policy "en_progress_update" on public.en_progress for update to anon, authenticated using (true) with check (true);

grant select on public.en_lessons, public.en_chunks to anon, authenticated;
grant select, insert, update on public.en_progress to anon, authenticated;
