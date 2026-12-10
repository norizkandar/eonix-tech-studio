-- SMART ACADEMY V20.4
-- Secure pending applications for Teacher / Parent account access.
-- Run once in the Supabase SQL Editor. This does NOT grant users permission
-- to change profiles.role. New profiles retain the database default 'student'.

create table if not exists public.account_role_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_role text not null
    check (requested_role in ('teacher', 'parent')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  constraint account_role_applications_user_role_unique
    unique (user_id, requested_role)
);

alter table public.account_role_applications enable row level security;

drop policy if exists "role_applications_select_own_or_admin"
  on public.account_role_applications;
create policy "role_applications_select_own_or_admin"
  on public.account_role_applications
  for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

drop policy if exists "role_applications_insert_own_pending"
  on public.account_role_applications;
create policy "role_applications_insert_own_pending"
  on public.account_role_applications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and requested_role in ('teacher', 'parent')
    and status = 'pending'
    and reviewed_at is null
    and reviewed_by is null
  );

drop policy if exists "role_applications_update_admin"
  on public.account_role_applications;
create policy "role_applications_update_admin"
  on public.account_role_applications
  for update to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

revoke all on public.account_role_applications from anon, authenticated;
grant select on public.account_role_applications to authenticated;
grant insert (user_id, requested_role)
  on public.account_role_applications to authenticated;
grant update (status, reviewed_at, reviewed_by)
  on public.account_role_applications to authenticated;

-- Only an admin-authorized database update can approve an application.
-- The trigger performs the privileged role change server-side; the browser
-- never receives permission to update profiles.role.
create or replace function public.apply_approved_account_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' and old.status is distinct from new.status then
    if new.requested_role not in ('teacher', 'parent') then
      raise exception 'Invalid requested role';
    end if;

    update public.profiles
       set role = new.requested_role
     where id = new.user_id;

    new.reviewed_at := coalesce(new.reviewed_at, now());
    new.reviewed_by := coalesce(new.reviewed_by, auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists account_role_application_approval
  on public.account_role_applications;
create trigger account_role_application_approval
before update of status on public.account_role_applications
for each row
execute function public.apply_approved_account_role();

comment on table public.account_role_applications is
  'Pending teacher/parent access requests. Role changes occur only after an admin-authorized approval.';
