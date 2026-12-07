-- SMART ACADEMY V17 PERSONAL LEARNING MODULES
-- Adds only new tables. Does not drop or modify existing data.

create table if not exists public.study_flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text check (subject is null or char_length(subject) <= 80),
  question text not null check (char_length(question) between 1 and 500),
  answer text not null check (char_length(answer) between 1 and 2000),
  needs_revision boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists study_flashcards_user_created_idx on public.study_flashcards(user_id, created_at desc);
alter table public.study_flashcards enable row level security;
drop policy if exists "study_flashcards_owner_all" on public.study_flashcards;
create policy "study_flashcards_owner_all" on public.study_flashcards for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.learning_path_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  subject text check (subject is null or char_length(subject) <= 80),
  notes text check (notes is null or char_length(notes) <= 500),
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists learning_path_user_created_idx on public.learning_path_items(user_id, created_at);
alter table public.learning_path_items enable row level security;
drop policy if exists "learning_path_items_owner_all" on public.learning_path_items;
create policy "learning_path_items_owner_all" on public.learning_path_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
