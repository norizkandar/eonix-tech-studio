-- SMART ACADEMY V20.4 — PARENT MONITORING V1
-- Actual schema migration based on the Supabase schema supplied for this project.
--
-- Existing public.parent_children is PRESERVED:
--   id bigint, parent_id uuid, student_id uuid,
--   status text ('pending','approved','rejected'),
--   created_at timestamptz, verified_at timestamptz.
--
-- This migration:
--   1. Creates the parent link request workflow.
--   2. Adds secure Student approval RPCs.
--   3. Applies Parent read policies to the actual tables.
--   4. Replaces broad SELECT policies where previously identified.
--
-- It does NOT create attendance_records or grade_records.

begin;

-- =========================================================
-- A. PARENT LINK REQUEST WORKFLOW
-- =========================================================

create table if not exists public.parent_child_link_requests (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint parent_child_link_request_not_self check (parent_id <> student_id)
);

create unique index if not exists parent_child_link_one_pending
  on public.parent_child_link_requests(parent_id, student_id)
  where status = 'pending';

alter table public.parent_child_link_requests enable row level security;

drop policy if exists parent_child_link_request_participant_read
  on public.parent_child_link_requests;

create policy parent_child_link_request_participant_read
  on public.parent_child_link_requests
  for select
  to authenticated
  using (parent_id = auth.uid() or student_id = auth.uid());

revoke all on public.parent_child_link_requests from anon, authenticated;
grant select on public.parent_child_link_requests to authenticated;

create or replace function public.request_parent_child_link(p_student_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_student_id is null or p_student_id = auth.uid() then
    raise exception 'Invalid student account';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'parent'
  ) then
    raise exception 'Only a Parent account can send a request';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = p_student_id and role = 'student'
  ) then
    raise exception 'Student account not found';
  end if;

  if exists (
    select 1 from public.parent_children
    where parent_id = auth.uid()
      and student_id = p_student_id
      and status = 'approved'
  ) then
    raise exception 'This student is already linked';
  end if;

  insert into public.parent_child_link_requests(parent_id, student_id, status)
  values (auth.uid(), p_student_id, 'pending')
  on conflict (parent_id, student_id) where status = 'pending'
  do update set created_at = now()
  returning id into v_request_id;

  return v_request_id;
end;
$$;

create or replace function public.respond_parent_child_link(
  p_request_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.parent_child_link_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'student'
  ) then
    raise exception 'Only the Student account can respond';
  end if;

  select *
  into v_request
  from public.parent_child_link_requests
  where id = p_request_id
    and student_id = auth.uid()
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Pending request not found';
  end if;

  update public.parent_child_link_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      responded_at = now()
  where id = p_request_id;

  if p_approve then
    insert into public.parent_children
      (parent_id, student_id, status, created_at, verified_at)
    values
      (v_request.parent_id, v_request.student_id, 'approved', now(), now())
    on conflict (parent_id, student_id)
    do update set status = 'approved', verified_at = now();
  end if;
end;
$$;

revoke all on function public.request_parent_child_link(uuid) from public, anon;
revoke all on function public.respond_parent_child_link(uuid, boolean) from public, anon;
grant execute on function public.request_parent_child_link(uuid) to authenticated;
grant execute on function public.respond_parent_child_link(uuid, boolean) to authenticated;


-- =========================================================
-- B. CLASS MEMBERSHIPS AND CLASSES
-- =========================================================

drop policy if exists class_members_parent_read_child_membership
  on public.class_members;

create policy class_members_parent_read_child_membership
  on public.class_members
  for select to authenticated
  using (
    exists (
      select 1
      from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = class_members.student_id
        and pc.status = 'approved'
    )
  );

drop policy if exists teachers_read_own_class_members
  on public.class_members;

create policy teachers_read_own_class_members
  on public.class_members
  for select to authenticated
  using (
    exists (
      select 1
      from public.classes c
      where c.id = class_members.class_id
        and c.teacher_id = auth.uid()
    )
  );

drop policy if exists "Authenticated users can view classes"
  on public.classes;

drop policy if exists classes_role_scoped_read
  on public.classes;

create policy classes_role_scoped_read
  on public.classes
  for select to authenticated
  using (
    coalesce(is_published, false) = true
    or teacher_id = auth.uid()
    or exists (
      select 1
      from public.class_members cm
      where cm.class_id = classes.id
        and cm.student_id = auth.uid()
        and cm.status = 'active'
    )
    or exists (
      select 1
      from public.class_members cm
      join public.parent_children pc on pc.student_id = cm.student_id
      where cm.class_id = classes.id
        and cm.status = 'active'
        and pc.parent_id = auth.uid()
        and pc.status = 'approved'
    )
  );


-- =========================================================
-- C. HOMEWORK AND LESSONS
-- =========================================================

drop policy if exists "Authenticated users can view homework"
  on public.homework;

drop policy if exists homework_student_read
  on public.homework;

create policy homework_student_read
  on public.homework
  for select to authenticated
  using (
    exists (
      select 1
      from public.class_members cm
      where cm.class_id = homework.class_id
        and cm.student_id = auth.uid()
        and cm.status = 'active'
    )
  );

drop policy if exists homework_parent_read_child
  on public.homework;

create policy homework_parent_read_child
  on public.homework
  for select to authenticated
  using (
    exists (
      select 1
      from public.class_members cm
      join public.parent_children pc on pc.student_id = cm.student_id
      where cm.class_id = homework.class_id
        and cm.status = 'active'
        and pc.parent_id = auth.uid()
        and pc.status = 'approved'
    )
  );

drop policy if exists lessons_parent_read_child
  on public.lessons;

create policy lessons_parent_read_child
  on public.lessons
  for select to authenticated
  using (
    exists (
      select 1
      from public.class_members cm
      join public.parent_children pc on pc.student_id = cm.student_id
      where cm.class_id = lessons.class_id
        and cm.status = 'active'
        and pc.parent_id = auth.uid()
        and pc.status = 'approved'
    )
  );


-- =========================================================
-- D. QUIZZES
-- =========================================================

drop policy if exists "Authenticated users can view quizzes"
  on public.quizzes;

drop policy if exists teachers_read_own_quizzes
  on public.quizzes;

create policy teachers_read_own_quizzes
  on public.quizzes
  for select to authenticated
  using (
    exists (
      select 1 from public.classes c
      where c.id = quizzes.class_id
        and c.teacher_id = auth.uid()
    )
  );

drop policy if exists students_read_joined_quizzes
  on public.quizzes;

create policy students_read_joined_quizzes
  on public.quizzes
  for select to authenticated
  using (
    exists (
      select 1 from public.class_members cm
      where cm.class_id = quizzes.class_id
        and cm.student_id = auth.uid()
        and cm.status = 'active'
    )
  );

drop policy if exists parents_read_child_quizzes
  on public.quizzes;

create policy parents_read_child_quizzes
  on public.quizzes
  for select to authenticated
  using (
    exists (
      select 1
      from public.class_members cm
      join public.parent_children pc on pc.student_id = cm.student_id
      where cm.class_id = quizzes.class_id
        and cm.status = 'active'
        and pc.parent_id = auth.uid()
        and pc.status = 'approved'
    )
  );


-- =========================================================
-- E. STUDENT PROFILES
-- =========================================================

drop policy if exists "Authenticated users can view student profiles"
  on public.profiles;

drop policy if exists parents_read_approved_child_profiles
  on public.profiles;

create policy parents_read_approved_child_profiles
  on public.profiles
  for select to authenticated
  using (
    role = 'student'
    and exists (
      select 1
      from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = profiles.id
        and pc.status = 'approved'
    )
  );

drop policy if exists teachers_read_own_students
  on public.profiles;

create policy teachers_read_own_students
  on public.profiles
  for select to authenticated
  using (
    role = 'student'
    and exists (
      select 1
      from public.class_members cm
      join public.classes c on c.id = cm.class_id
      where cm.student_id = profiles.id
        and c.teacher_id = auth.uid()
    )
  );


-- =========================================================
-- F. PARENT READ-ONLY ACCESS TO ACADEMIC RECORDS
-- =========================================================

drop policy if exists parent_read_child_attendance
  on public.attendance;

create policy parent_read_child_attendance
  on public.attendance
  for select to authenticated
  using (
    exists (
      select 1 from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = attendance.student_id
        and pc.status = 'approved'
    )
  );

drop policy if exists parent_read_child_submissions
  on public.homework_submissions;

create policy parent_read_child_submissions
  on public.homework_submissions
  for select to authenticated
  using (
    exists (
      select 1 from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = homework_submissions.student_id
        and pc.status = 'approved'
    )
  );

drop policy if exists parent_read_child_quiz_attempts
  on public.quiz_attempts;

create policy parent_read_child_quiz_attempts
  on public.quiz_attempts
  for select to authenticated
  using (
    exists (
      select 1 from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = quiz_attempts.student_id
        and pc.status = 'approved'
    )
  );

drop policy if exists parent_read_child_progress
  on public.student_progress;

create policy parent_read_child_progress
  on public.student_progress
  for select to authenticated
  using (
    exists (
      select 1 from public.parent_children pc
      where pc.parent_id = auth.uid()
        and pc.student_id = student_progress.student_id
        and pc.status = 'approved'
    )
  );

commit;
