-- SMART ACADEMY V20.4 — Live Classroom database setup
-- Uses the existing classes and class_members tables.
-- Run once in Supabase SQL Editor if public.live_classes does not already exist.

create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'live' check (status in ('live','ended')),
  created_at timestamptz not null default now()
);

create index if not exists live_classes_class_status_idx
  on public.live_classes (class_id, status);

alter table public.live_classes enable row level security;

drop policy if exists "live_classes_teacher_insert" on public.live_classes;
create policy "live_classes_teacher_insert"
on public.live_classes for insert to authenticated
with check (
  teacher_id = auth.uid()
  and exists (
    select 1 from public.classes c
    where c.id = live_classes.class_id
      and c.teacher_id = auth.uid()
  )
);

drop policy if exists "live_classes_participant_select" on public.live_classes;
create policy "live_classes_participant_select"
on public.live_classes for select to authenticated
using (
  exists (
    select 1 from public.classes c
    where c.id = live_classes.class_id
      and c.teacher_id = auth.uid()
  )
  or exists (
    select 1 from public.class_members cm
    where cm.class_id = live_classes.class_id
      and cm.student_id = auth.uid()
      and cm.status = 'active'
  )
);

drop policy if exists "live_classes_teacher_update" on public.live_classes;
create policy "live_classes_teacher_update"
on public.live_classes for update to authenticated
using (
  teacher_id = auth.uid()
  and exists (
    select 1 from public.classes c
    where c.id = live_classes.class_id
      and c.teacher_id = auth.uid()
  )
)
with check (
  teacher_id = auth.uid()
  and exists (
    select 1 from public.classes c
    where c.id = live_classes.class_id
      and c.teacher_id = auth.uid()
  )
);

grant select, insert, update on public.live_classes to authenticated;
