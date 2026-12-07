SMART ACADEMY V15 — FULL UPGRADE
Eonix Tech Studio

PROJECT FILES
- index.html
- styles.css
- app.js
- enhancements.js
- manifest.webmanifest
- service-worker.js
- assets/smart-academy-mark.svg
- README-V13.txt
- README-V14.txt
- README-V15.txt
- V15-Supabase-Migration.sql

V15 ADDITIONS
1. Calendar & timetable events
2. Attendance records
3. Gradebook / assessment results
4. Learning resource library
5. Personal study planner
6. Reports & analytics summary

INSTALL
1. Extract the ZIP and open this project folder in VS Code.
2. In Supabase Dashboard, open SQL Editor and run V15-Supabase-Migration.sql.
3. Confirm the SQL completes successfully. It creates five new tables and RLS policies; it does not replace existing V14 tables.
4. Run the folder using VS Code Live Server.
5. Sign in and open the new modules from the sidebar.

IMPORTANT NOTES
- Keep all project files and the assets folder together.
- Existing V14 application logic and Supabase/LiveKit configuration are retained.
- New V15 modules require the SQL migration. Until it is run, those modules will show a setup message or unavailable counts.
- Attendance and grade entry by teachers use a student's Supabase Auth user ID. The UI does not currently provide a student directory picker.
- Resource reads are restricted by the migration to the owner, the class teacher, or a class member. Parent access is not included in this first V15 migration.
- Reports show only data permitted by Supabase Row Level Security. They are not official transcripts.
- Live Supabase and LiveKit integration must be tested against the owner's actual project.
