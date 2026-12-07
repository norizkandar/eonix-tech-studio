SMART ACADEMY V16 — FULL UPGRADE
================================

This is a complete V16 folder based on the supplied V15 project.

V16 additions
-------------
1. Focus Mode study timer (15 / 25 / 45 minutes).
2. Start, pause and reset controls.
3. Completed focus-session count saved locally in this browser.
4. Responsive floating launcher and keyboard Escape close.
5. Existing V15 application, navigation, authentication, classes, and Supabase integration retained.

Files
-----
- index.html: app shell and script loading
- app.js: existing Smart Academy application
- styles.css: existing V15 styles
- enhancements.js: existing V15 command/navigation enhancements
- focus-mode.js: new V16 Focus Mode feature
- V15-Supabase-Migration.sql: existing V15 migration; unchanged
- service-worker.js / manifest.webmanifest: existing PWA files

How to run
----------
1. Extract this folder.
2. Open the folder in VS Code.
3. Run it through a local web server (VS Code Live Server is suitable); avoid opening index.html as file://.
4. For hosted use, upload the folder contents to your existing static hosting / GitHub Pages setup.

Supabase
--------
The project keeps the existing Supabase URL and publishable key in app.js.
Do not put a Supabase service-role key in frontend code.
The V15 migration remains separate; V16 Focus Mode is local-only and requires no SQL migration.

Important
---------
This upgrade is additive. It does not replace or reset your Supabase database.
Test login and your existing role-based screens after deployment.
