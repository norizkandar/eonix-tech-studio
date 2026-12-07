-- SMART ACADEMY V15 DATABASE MIGRATION
-- Run in Supabase Dashboard > SQL Editor.
-- This migration adds new tables only; it does not alter existing V14 tables.

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  event_type text not null default 'other' check (event_type in ('class','assessment','study','reminder','other')),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null,
  student_id uuid not null references auth.users(id) on delete cascade,
  teacher_id uuid references auth.users(id) on delete set null,
  attendance_date date not null default current_date,
  status text not null default 'present' check (status in ('present','late','absent','excused')),
  created_at timestamptz not null default now(),
  unique(class_id, student_id, attendance_date)
);

create table if not exists public.grade_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null,
  student_id uuid not null references auth.users(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  score numeric(8,2) not null check (score >= 0),
  max_score numeric(8,2) not null check (max_score > 0 and score <= max_score),
  graded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid,
  title text not null check (char_length(title) between 1 and 140),
  description text,
  resource_type text not null default 'link' check (resource_type in ('link','document','video','worksheet')),
  resource_url text not null check (resource_url like 'https://%'),
  created_at timestamptz not null default now()
);

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  description text,
  due_at timestamptz,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists calendar_events_user_start_idx on public.calendar_events(user_id, starts_at);
create index if not exists attendance_student_date_idx on public.attendance_records(student_id, attendance_date desc);
create index if not exists attendance_teacher_date_idx on public.attendance_records(teacher_id, attendance_date desc);
create index if not exists grade_student_date_idx on public.grade_records(student_id, graded_at desc);
create index if not exists grade_teacher_date_idx on public.grade_records(teacher_id, graded_at desc);
create index if not exists resources_class_created_idx on public.learning_resources(class_id, created_at desc);
create index if not exists study_tasks_user_due_idx on public.study_tasks(user_id, due_at);

alter table public.calendar_events enable row level security;
alter table public.attendance_records enable row level security;
alter table public.grade_records enable row level security;
alter table public.learning_resources enable row level security;
alter table public.study_tasks enable row level security;

-- Calendar and personal planner records are private to their owner.
drop policy if exists "calendar_events_owner_all" on public.calendar_events;
create policy "calendar_events_owner_all" on public.calendar_events for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "study_tasks_owner_all" on public.study_tasks;
create policy "study_tasks_owner_all" on public.study_tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Attendance: student can view own records; teacher can view/maintain records attributed to them.
drop policy if exists "attendance_select_participant" on public.attendance_records;
create policy "attendance_select_participant" on public.attendance_records for select to authenticated using (student_id = auth.uid() or teacher_id = auth.uid());
drop policy if exists "attendance_insert_student_or_teacher" on public.attendance_records;
create policy "attendance_insert_student_or_teacher" on public.attendance_records for insert to authenticated with check (
  (student_id = auth.uid() and teacher_id is null and exists (
    select 1 from public.class_members cm where cm.class_id = attendance_records.class_id and cm.student_id = auth.uid()
  ))
  or
  (teacher_id = auth.uid() and exists (
    select 1 from public.classes c where c.id = attendance_records.class_id and c.teacher_id = auth.uid()
  ) and exists (
    select 1 from public.class_members cm where cm.class_id = attendance_records.class_id and cm.student_id = attendance_records.student_id
  ))
);
drop policy if exists "attendance_update_teacher" on public.attendance_records;
create policy "attendance_update_teacher" on public.attendance_records for update to authenticated
using (teacher_id = auth.uid() and exists (select 1 from public.classes c where c.id = attendance_records.class_id and c.teacher_id = auth.uid()))
with check (teacher_id = auth.uid() and exists (select 1 from public.classes c where c.id = attendance_records.class_id and c.teacher_id = auth.uid()));

-- Grade records: students read their own; teachers create/read their own grading records.
drop policy if exists "grade_select_participant" on public.grade_records;
create policy "grade_select_participant" on public.grade_records for select to authenticated using (student_id = auth.uid() or teacher_id = auth.uid());
drop policy if exists "grade_insert_teacher" on public.grade_records;
create policy "grade_insert_teacher" on public.grade_records for insert to authenticated with check (
  teacher_id = auth.uid()
  and exists (select 1 from public.classes c where c.id = grade_records.class_id and c.teacher_id = auth.uid())
  and exists (select 1 from public.class_members cm where cm.class_id = grade_records.class_id and cm.student_id = grade_records.student_id)
);
drop policy if exists "grade_update_teacher" on public.grade_records;
create policy "grade_update_teacher" on public.grade_records for update to authenticated
using (teacher_id = auth.uid() and exists (select 1 from public.classes c where c.id = grade_records.class_id and c.teacher_id = auth.uid()))
with check (teacher_id = auth.uid() and exists (select 1 from public.classes c where c.id = grade_records.class_id and c.teacher_id = auth.uid()));
drop policy if exists "grade_delete_teacher" on public.grade_records;
create policy "grade_delete_teacher" on public.grade_records for delete to authenticated using (teacher_id = auth.uid());

-- Resources: owner controls their records; authenticated users can read shared records.
drop policy if exists "resources_read_authenticated" on public.learning_resources;
create policy "resources_read_authenticated" on public.learning_resources for select to authenticated using (
  owner_id = auth.uid()
  or (class_id is not null and exists (select 1 from public.classes c where c.id = learning_resources.class_id and c.teacher_id = auth.uid()))
  or (class_id is not null and exists (select 1 from public.class_members cm where cm.class_id = learning_resources.class_id and cm.student_id = auth.uid()))
);
drop policy if exists "resources_owner_insert" on public.learning_resources;
create policy "resources_owner_insert" on public.learning_resources for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "resources_owner_update" on public.learning_resources;
create policy "resources_owner_update" on public.learning_resources for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "resources_owner_delete" on public.learning_resources;
create policy "resources_owner_delete" on public.learning_resources for delete to authenticated using (owner_id = auth.uid());

-- Minimal grants for authenticated app sessions.
grant select, insert, update, delete on public.calendar_events to authenticated;
grant select, insert, update, delete on public.attendance_records to authenticated;
grant select, insert, update, delete on public.grade_records to authenticated;
grant select, insert, update, delete on public.learning_resources to authenticated;
grant select, insert, update, delete on public.study_tasks to authenticated;
