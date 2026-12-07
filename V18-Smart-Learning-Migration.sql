-- SMART ACADEMY V18 — SMART LEARNING
-- Additive migration. Does not drop existing tables or alter V17 records.
create extension if not exists pgcrypto;

create table if not exists public.sa_user_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_type text not null check (content_type in ('lesson','topic','resource','note','question','other')),
  content_id text not null,
  title text not null check (char_length(title) between 1 and 180),
  subject text check (subject is null or char_length(subject) <= 100),
  content_url text,
  created_at timestamptz not null default now(),
  unique(user_id, content_type, content_id)
);
create index if not exists sa_bookmarks_user_created_idx on public.sa_user_bookmarks(user_id, created_at desc);
alter table public.sa_user_bookmarks enable row level security;
drop policy if exists sa_bookmarks_owner_all on public.sa_user_bookmarks;
create policy sa_bookmarks_owner_all on public.sa_user_bookmarks for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.sa_recent_learning (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_type text not null,
  content_id text not null,
  title text not null check (char_length(title) between 1 and 180),
  subject text,
  content_url text,
  last_viewed_at timestamptz not null default now(),
  unique(user_id, content_type, content_id)
);
create index if not exists sa_recent_user_viewed_idx on public.sa_recent_learning(user_id, last_viewed_at desc);
alter table public.sa_recent_learning enable row level security;
drop policy if exists sa_recent_owner_all on public.sa_recent_learning;
create policy sa_recent_owner_all on public.sa_recent_learning for all to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Teacher-owned assessment metadata. Student visibility is limited to published assessments.
create table if not exists public.sa_assessments (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  subject text,
  description text,
  duration_minutes integer not null default 30 check (duration_minutes between 1 and 240),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.sa_assessments enable row level security;
drop policy if exists sa_assessments_teacher_manage on public.sa_assessments;
create policy sa_assessments_teacher_manage on public.sa_assessments for all to authenticated
using (created_by = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')))
with check (created_by = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')));
drop policy if exists sa_assessments_student_read on public.sa_assessments;
create policy sa_assessments_student_read on public.sa_assessments for select to authenticated using (is_published = true);

create table if not exists public.sa_exam_questions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  question_text text not null check (char_length(question_text) between 1 and 1000),
  options jsonb not null,
  explanation text,
  created_at timestamptz not null default now()
);
alter table public.sa_exam_questions enable row level security;
drop policy if exists sa_questions_teacher_manage on public.sa_exam_questions;
create policy sa_questions_teacher_manage on public.sa_exam_questions for all to authenticated
using (created_by = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')))
with check (created_by = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')));
-- Answer keys are never directly readable by students.
create table if not exists public.sa_exam_answer_keys (
  question_id uuid primary key references public.sa_exam_questions(id) on delete cascade,
  correct_option text not null check (correct_option in ('A','B','C','D'))
);
alter table public.sa_exam_answer_keys enable row level security;
drop policy if exists sa_answer_keys_teacher_read on public.sa_exam_answer_keys;
create policy sa_answer_keys_teacher_read on public.sa_exam_answer_keys for select to authenticated
using (exists(select 1 from public.sa_exam_questions q where q.id=question_id and q.created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin'))));
drop policy if exists sa_answer_keys_teacher_insert on public.sa_exam_answer_keys;
create policy sa_answer_keys_teacher_insert on public.sa_exam_answer_keys for insert to authenticated
with check (exists(select 1 from public.sa_exam_questions q where q.id=question_id and q.created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin'))));
drop policy if exists sa_answer_keys_teacher_update on public.sa_exam_answer_keys;
create policy sa_answer_keys_teacher_update on public.sa_exam_answer_keys for update to authenticated
using (exists(select 1 from public.sa_exam_questions q where q.id=question_id and q.created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin'))))
with check (exists(select 1 from public.sa_exam_questions q where q.id=question_id and q.created_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin'))));

create table if not exists public.sa_assessment_questions (
  assessment_id uuid not null references public.sa_assessments(id) on delete cascade,
  question_id uuid not null references public.sa_exam_questions(id) on delete cascade,
  position integer not null default 0,
  primary key(assessment_id, question_id)
);
alter table public.sa_assessment_questions enable row level security;
drop policy if exists sa_assessment_questions_teacher_manage on public.sa_assessment_questions;
create policy sa_assessment_questions_teacher_manage on public.sa_assessment_questions for all to authenticated
using (exists(select 1 from public.sa_assessments a where a.id=assessment_id and a.created_by=auth.uid()))
with check (exists(select 1 from public.sa_assessments a where a.id=assessment_id and a.created_by=auth.uid()));
drop policy if exists sa_assessment_questions_student_read on public.sa_assessment_questions;
create policy sa_assessment_questions_student_read on public.sa_assessment_questions for select to authenticated
using (exists(select 1 from public.sa_assessments a where a.id=assessment_id and a.is_published=true));

drop policy if exists sa_questions_student_read on public.sa_exam_questions;
create policy sa_questions_student_read on public.sa_exam_questions for select to authenticated
using (exists(select 1 from public.sa_assessment_questions aq join public.sa_assessments a on a.id=aq.assessment_id where aq.question_id=id and a.is_published=true));

create table if not exists public.sa_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.sa_assessments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score_percent numeric(5,2),
  correct_count integer,
  question_count integer,
  created_at timestamptz not null default now()
);
alter table public.sa_assessment_attempts enable row level security;
drop policy if exists sa_attempt_owner_read on public.sa_assessment_attempts;
create policy sa_attempt_owner_read on public.sa_assessment_attempts for select to authenticated using (user_id=auth.uid());
drop policy if exists sa_attempt_teacher_read on public.sa_assessment_attempts;
create policy sa_attempt_teacher_read on public.sa_assessment_attempts for select to authenticated
using (exists(select 1 from public.sa_assessments a where a.id=assessment_id and a.created_by=auth.uid()));
-- No direct client insert/update/delete: RPCs own attempt lifecycle.
revoke insert, update, delete on public.sa_assessment_attempts from authenticated;

create table if not exists public.sa_assessment_answers (
  attempt_id uuid not null references public.sa_assessment_attempts(id) on delete cascade,
  question_id uuid not null references public.sa_exam_questions(id) on delete cascade,
  selected_option text,
  is_correct boolean,
  primary key(attempt_id, question_id)
);
alter table public.sa_assessment_answers enable row level security;
drop policy if exists sa_answers_owner_read on public.sa_assessment_answers;
create policy sa_answers_owner_read on public.sa_assessment_answers for select to authenticated
using (exists(select 1 from public.sa_assessment_attempts t where t.id=attempt_id and t.user_id=auth.uid() and t.submitted_at is not null));
revoke insert, update, delete on public.sa_assessment_answers from authenticated;

create or replace function public.sa_start_assessment(p_assessment_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_assessment public.sa_assessments%rowtype; v_attempt public.sa_assessment_attempts%rowtype; v_questions jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_assessment from public.sa_assessments where id=p_assessment_id and is_published=true;
  if not found then raise exception 'Assessment is unavailable'; end if;
  insert into public.sa_assessment_attempts(assessment_id,user_id,expires_at)
  values(p_assessment_id,auth.uid(),now()+make_interval(mins=>v_assessment.duration_minutes))
  returning * into v_attempt;
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'question_text',q.question_text,'options',q.options) order by aq.position), '[]'::jsonb)
  into v_questions
  from public.sa_assessment_questions aq join public.sa_exam_questions q on q.id=aq.question_id
  where aq.assessment_id=p_assessment_id;
  if jsonb_array_length(v_questions)=0 then raise exception 'This assessment has no questions'; end if;
  return jsonb_build_object('attempt_id',v_attempt.id,'expires_at',v_attempt.expires_at,'questions',v_questions);
end; $$;

create or replace function public.sa_submit_assessment(p_attempt_id uuid,p_answers jsonb)
returns table(score_percent numeric,correct_count integer,question_count integer)
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_attempt public.sa_assessment_attempts%rowtype; v_total integer; v_correct integer; v_item record; v_choice text;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_attempt from public.sa_assessment_attempts where id=p_attempt_id and user_id=auth.uid() for update;
  if not found then raise exception 'Attempt not found'; end if;
  if v_attempt.submitted_at is not null then raise exception 'Attempt already submitted'; end if;
  if now() > v_attempt.expires_at + interval '3 seconds' then raise exception 'Assessment time has expired'; end if;
  select count(*) into v_total from public.sa_assessment_questions where assessment_id=v_attempt.assessment_id;
  if v_total=0 then raise exception 'Assessment has no questions'; end if;
  v_correct:=0;
  for v_item in
    select q.id,k.correct_option from public.sa_assessment_questions aq
    join public.sa_exam_questions q on q.id=aq.question_id
    join public.sa_exam_answer_keys k on k.question_id=q.id
    where aq.assessment_id=v_attempt.assessment_id
  loop
    v_choice:=p_answers->>v_item.id::text;
    if v_choice is not null and v_choice=v_item.correct_option then v_correct:=v_correct+1; end if;
    insert into public.sa_assessment_answers(attempt_id,question_id,selected_option,is_correct)
    values(v_attempt.id,v_item.id,v_choice,v_choice=v_item.correct_option)
    on conflict(attempt_id,question_id) do update set selected_option=excluded.selected_option,is_correct=excluded.is_correct;
  end loop;
  update public.sa_assessment_attempts set submitted_at=now(),correct_count=v_correct,question_count=v_total,
    score_percent=round((v_correct::numeric/v_total)*100,2) where id=v_attempt.id;
  return query select round((v_correct::numeric/v_total)*100,2),v_correct,v_total;
end; $$;

revoke all on function public.sa_start_assessment(uuid) from public;
revoke all on function public.sa_submit_assessment(uuid,jsonb) from public;
grant execute on function public.sa_start_assessment(uuid) to authenticated;
grant execute on function public.sa_submit_assessment(uuid,jsonb) to authenticated;

-- Security note: provider/service-role secrets must never be placed in browser JavaScript.
