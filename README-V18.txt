SMART ACADEMY V18 — SMART LEARNING
BEYOND THE GRADE
POWERED BY VULORA AI

OVERVIEW
V18 upgrades the supplied V17 project additively. It retains the original application files, Supabase authentication, existing classes, homework, notes, quizzes, LiveKit classroom code, Focus Mode, V17 intro, V17 Learning Path and V17 Flashcards.

V18 ADDITIONS
- Smart Bookmarks: private per-user bookmarks with duplicate prevention.
- Recently Viewed storage: private per-user activity records and a recent-activity view.
- Exam Center / Exam Builder: teachers can create assessments, add multiple-choice questions, and publish/unpublish them.
- Timed student assessments: the server creates the attempt and expiry timestamp; a database RPC grades submitted answers. Correct answer keys are stored in a separate table and are not directly readable by students.
- Responsive exam question and result screens.
- Additive Supabase migration and versioned PWA shell cache.

INSTALLATION
1. Extract the complete ZIP.
2. Open the existing Supabase project used by V17.
3. Run V18-Smart-Learning-Migration.sql in Supabase SQL Editor. Do not skip the V17 and V15 migrations if they have not already been applied.
4. Serve this folder over HTTP(S), for example: python -m http.server 8000
5. Open http://localhost:8000 and sign in.
6. Reload after migration. Hard-refresh if an older service worker still serves cached files.

DATABASE / SECURITY
- V18 migration only creates new tables, indexes, policies and RPC functions. It does not drop existing tables.
- Bookmarks and recently viewed records are restricted to their owner by RLS.
- Assessment creation and question management are limited to authenticated profiles whose role is teacher or admin.
- Students can read only published assessment metadata and linked question text/options.
- Correct options are held in sa_exam_answer_keys with teacher-only read access.
- Students cannot directly insert or update attempt records/answers; start and grading use server-side RPC functions.
- Review controls and parent-child assessment reporting are not included in this V18 iteration.
- Existing parent-child access remains governed by the V17 schema/policies and is not expanded by this migration.

IMPORTANT ROLE NOTE
The current app's role display comes from its existing profile/auth implementation. V18 SQL checks profiles.role for teacher/admin privileges. Verify that your trusted admin workflow sets profiles.role correctly. Do not let public signup set privileged roles.

VULORA AI
No VULORA AI endpoint, API schema, or credentials were supplied. No invented endpoint or fake AI response has been added. Obtain official provider documentation and connect through a secure server-side proxy. Never put private API keys in app.js.

TESTING STATUS
Static checks can be run locally, but this build environment cannot sign in to your Supabase project or validate its live RLS configuration. Before production, test:
[ ] Student and teacher sign-in
[ ] V18 migration applies successfully
[ ] Student bookmark add/remove and private ownership
[ ] Recently viewed upsert and per-user filtering
[ ] Teacher creates assessment and adds questions
[ ] Teacher publishes assessment
[ ] Student starts and submits timed assessment
[ ] Server rejects duplicate submission and expired/invalid attempt operations
[ ] Mobile exam layout
[ ] Existing V17 classes, homework, notes, quiz, LiveKit and Focus Mode
[ ] PWA cache refresh

FILES
- app.js: V18 navigation, bookmarks, recent activity, exam builder and timed exam screens
- styles.css: V18 responsive exam and learning styles
- V18-Smart-Learning-Migration.sql: additive database schema, RLS and assessment RPCs
- README-V18.txt: setup and test guide
- Original V17 assets and source files retained

LIMITATIONS
- The V18 assessment builder currently supports multiple-choice questions with four options.
- There is no randomized practice mode, short-answer grading, exam review screen, parent analytics extension, or AI question generation in this iteration.
- Existing V17 Learning Path and Flashcards are preserved; this upgrade does not silently replace their data model.
- Live authentication, database policies, and real-time classroom features require testing with your Supabase and LiveKit configuration.


V19 UPDATE: TikTok LIVE-inspired Live Classroom interface added. See README-V19-LIVE-CLASSROOM.txt for implementation status and LiveKit requirements.
