# SMART ACADEMY V20.4 — PARENT MONITORING V1

## Package
This is an updated copy of the supplied Smart Academy V20.4 source project.
Student, Teacher, authentication, LiveKit and Vulora AI source modules are retained.
Parent Monitoring code is updated to use the Supabase schema confirmed for this project.

## Parent features
- Separate Parent navigation and monitoring dashboard.
- Approved child account linking (student must approve).
- Linked child overview.
- Child class and subject overview.
- Homework and submission monitoring.
- Quiz attempts and results.
- Attendance history.
- Subject progress analytics.
- Print-friendly academic analytics page.
- Parent UI is read-only for academic records.

## Actual database tables used
- `profiles`
- `parent_children`
- `parent_child_link_requests` (created by the included SQL migration)
- `class_members`
- `classes`
- `subjects`
- `attendance`
- `homework`
- `homework_submissions`
- `quizzes`
- `quiz_attempts`
- `student_progress`

The code does not query `attendance_records` or `grade_records`.

## Supabase setup
1. Back up the database first.
2. Run `V20.4-PARENT-MONITORING-ACTUAL-SCHEMA.sql` in Supabase SQL Editor. It preserves the existing `parent_children` table, creates the approval request workflow, and applies the Parent RLS policies for the confirmed tables. It replaces the previously identified broad SELECT policies on classes, homework, quizzes and student profiles while retaining the existing Student/Teacher write policies.
3. Confirm the `parent_children.id` column has a database-generated default/identity because the approval RPC inserts a row without supplying `id`. If it does not, stop and add an appropriate identity/sequence before using the approval flow.
4. Test using two real test accounts: one Parent and one Student. Parent requests link using Student UUID; Student approves from the Student home page; Parent refreshes the dashboard.

## Important database assumptions
The frontend uses the confirmed columns:
- `attendance`: `id`, `class_id`, `student_id`, `attended`, `attended_at`
- `homework`: `id`, `class_id`, `title`, `description`, `due_at`, `created_at`, `teacher_id`
- `homework_submissions`: `id`, `homework_id`, `student_id`, `score`, `feedback`, `submitted_at`
- `quiz_attempts`: `id`, `quiz_id`, `student_id`, `score`, `started_at`, `completed_at`
- `quizzes`: `id`, `class_id`, `title`, `description`, `time_limit_minutes`
- `student_progress`: `id`, `student_id`, `subject_id`, `progress`, `lessons_completed`, `homework_completed`, `quiz_average`, `updated_at`
- `parent_children`: `id`, `parent_id`, `student_id`, `status`, `created_at`, `verified_at`

## Data interpretation
- Attendance percentage = rows where `attended = true` divided by returned attendance rows.
- Quiz average = arithmetic mean of non-null `quiz_attempts.score` values. The existing app records quiz scores as percentages.
- Homework monitoring pairs each active child class with its homework and matching submission.
- Missing records display as `—`; they are not fabricated as zero.
- Monthly PDF export is not implemented. The Analytics page has a browser print action.

## Security notes
- Parent data queries are read-only.
- Parent-child link creation and approval are performed through SECURITY DEFINER RPCs that validate the authenticated database role.
- Parents only see `parent_children.status = 'approved'` relationships in the frontend; RLS remains the actual security boundary.
- Never expose a Supabase service-role key in browser code.
- Review the RLS policies in Supabase before production deployment.

## Testing status
This package has been source-patched and JavaScript syntax checked where tooling is available. It has NOT been connected to or live-tested against your Supabase project, user accounts, GitHub Pages domain, or devices. Run the setup and test checklist before production use.

## Run locally
Serve the project folder with a local HTTP server (not `file://`). For example, use VS Code Live Server or another static server.
