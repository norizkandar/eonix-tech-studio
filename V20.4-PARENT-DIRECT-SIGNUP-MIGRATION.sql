-- SMART ACADEMY V20.4 — PARENT DIRECT SIGNUP ACTIVATION
-- Run once in Supabase SQL Editor AFTER reviewing the README.
-- Parent may self-select only the narrowly-scoped Parent role.
-- Teacher remains approval-based; browser code never writes profiles.role.
-- Parent academic data remains restricted by approved parent_children links.

begin;

create or replace function public.handle_smart_academy_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_type text;
  v_profile_role text;
  v_full_name text;
begin
  v_requested_type := lower(coalesce(new.raw_user_meta_data ->> 'requested_account_type', 'student'));

  if v_requested_type = 'parent' then
    v_profile_role := 'parent';
  else
    v_profile_role := 'student';
  end if;

  v_full_name := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');
  if v_full_name is null then
    v_full_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'User');
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, v_full_name, v_profile_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_smart_academy_new_user() from public, anon, authenticated;

drop trigger if exists on_smart_academy_auth_user_created on auth.users;
create trigger on_smart_academy_auth_user_created
after insert on auth.users
for each row execute function public.handle_smart_academy_new_user();

update public.profiles p
set role = 'parent'
from auth.users u
where u.id = p.id
  and lower(coalesce(u.raw_user_meta_data ->> 'requested_account_type', '')) = 'parent'
  and p.role = 'student';

commit;
