# Smart Academy V20.4 — Parent Direct Signup Patch

## Behaviour
- Student signup creates a Student profile.
- Parent signup creates a `profiles.role = 'parent'` profile immediately.
- Teacher signup remains approval-based; the profile stays Student until an administrator approves Teacher access.
- The frontend does not insert or update `profiles.role`.
- Parent academic access remains restricted by existing RLS policies to `public.parent_children` rows with `status = 'approved'`.

## Deployment
1. Back up the Supabase database.
2. Run `V20.4-PARENT-DIRECT-SIGNUP-MIGRATION.sql` once in Supabase SQL Editor.
3. Deploy the updated `index.html` and `app.js` together with the other project assets.
4. Clear browser cache / reload. The asset versions and service worker cache are updated.

The SQL installs an `auth.users` AFTER INSERT trigger. It creates a profile server-side. Only explicit `requested_account_type = 'parent'` metadata creates a Parent profile; all other values default to Student. It does not allow self-assignment of Teacher or Admin.

The migration repairs existing Student profiles only when their corresponding auth user's signup metadata explicitly says `parent`. It does not modify Teacher, Admin, or ordinary Student profiles.

## Parent-child security
A Parent can open the Parent Dashboard immediately, but academic records remain unavailable until the Student approves the Parent's link request. Keep the existing `request_parent_child_link` and `respond_parent_child_link` RPCs and approved-link RLS policies installed. Do not add broad `USING (true)` policies to academic tables. Never expose the Supabase service-role key in browser code.

## Existing accounts with missing metadata
If `auth.users.raw_user_meta_data.requested_account_type` is absent, the migration intentionally does not guess that the account is Parent. Such an account must be verified and corrected by an authorized database administrator.

## Verification
Static JavaScript syntax and ZIP integrity checks are performed. Live Supabase execution, email confirmation, runtime RLS behaviour and full browser testing cannot be performed without access to your Supabase project. Test in staging or after a database backup.
