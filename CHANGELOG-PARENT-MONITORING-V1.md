# V20.4 Parent Monitoring V1 — Change Log

- Replaced Parent queries for `attendance_records` and `grade_records` with the actual `attendance`, `quiz_attempts`, and `student_progress` tables.
- Added Parent views for classes, homework, quiz results, attendance, and subject analytics.
- Added Parent navigation entries for Classes and Homework.
- Restricted Parent child list to approved `parent_children` rows.
- Replaced the old incompatible Parent migration with an actual-schema request/approval migration.
- Kept the existing Student and Teacher navigation and feature code intact.
- No live Supabase integration test has been performed.

## Parent Direct Signup Patch
- Parent signup now activates `profiles.role = 'parent'` through a server-side `auth.users` trigger.
- Parent no longer enters the Teacher/Parent approval-request workflow.
- Teacher approval remains unchanged.
- Parent data remains restricted to approved Parent-Child relationships by RLS.
- Added `V20.4-PARENT-DIRECT-SIGNUP-MIGRATION.sql` and `PARENT-DIRECT-SIGNUP-README.md`.
