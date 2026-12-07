SMART ACADEMY V17 — FUTURE LEARNING | BEYOND THE GRADE
Powered by Vulora AI
Part of Eonix Tech Studio

PROJECT OVERVIEW
This is an upgrade of the supplied V16 web/PWA project. Existing Supabase authentication, LiveKit classroom integration, class workflows, homework, notes, quizzes, messaging, Focus Mode and V15 workspace modules have been retained in the source tree.

V17 CHANGES
- Premium midnight navy / cyan / electric-blue visual refresh and cinematic intro (Skip Intro; once per browser session; reduced-motion support).
- New personal Learning Path module with topic creation, completion tracking and deletion.
- New Flashcards module with create, reveal, mark-for-revision and delete actions.
- New Supabase migration for the two personal-learning tables with owner-only Row Level Security.
- Updated PWA manifest and versioned service-worker cache. Cross-origin/API data is not cached.
- Public registration remains Student by default; privileged roles must be granted through a trusted administrative process.

INSTALL / LOCAL DEVELOPMENT
1. Extract the ZIP.
2. Serve the folder through a local web server (for example VS Code Live Server, `python -m http.server 8000`, or any static host). Do not open index.html as file:// because Supabase auth redirects and service workers require an HTTP(S) origin.
3. Open the local URL in a modern browser.
4. Existing Supabase project configuration is in app.js. The publishable/anon key is intended for browser use; never put a service-role key in frontend code.

SUPABASE SETUP
1. Open the existing Supabase project used by V16.
2. Open SQL Editor.
3. Run V17-Supabase-Migration.sql.
4. Confirm study_flashcards and learning_path_items exist and RLS is enabled.
5. Existing V15 migration and existing policies remain required for the V15 modules.
6. Verify auth redirect URLs and email confirmation settings in Supabase Auth.

VULORA AI SETUP
The supplied project bundle does not include a VULORA AI API specification, endpoint, authentication method, or request schema. No endpoint or fake AI response has been invented or embedded. Before enabling AI features, obtain the official provider API documentation and configure a trusted server-side proxy. Store provider secrets only in server environment variables; never in app.js or other browser files. Add request validation, authorization, rate limits, timeouts and error handling on the server.

DEPLOYMENT
Deploy the complete folder to an HTTPS static host. Configure the Supabase Auth Site URL and allowed redirect URLs for the deployed domain. After deployment, refresh once to activate the V17 service worker. Test installability from the browser's install control.

TESTING CHECKLIST
[ ] Login / signup / logout / password reset
[ ] Student / teacher / parent role access
[ ] Classes and class codes
[ ] Homework, notes, quizzes and submissions
[ ] Live classroom (requires valid LiveKit server configuration)
[ ] Parent-child linking and parent data access
[ ] Learning Path create / complete / delete (requires V17 migration)
[ ] Flashcards create / reveal / mark / delete (requires V17 migration)
[ ] Theme switching and Focus Mode
[ ] Mobile navigation and responsive layout
[ ] PWA install and service-worker update
[ ] Supabase RLS policies
[ ] VULORA AI only after official API details are supplied

IMPORTANT LIMITATIONS
- This environment can perform static code checks, but cannot authenticate to your Supabase project or LiveKit server. Runtime integrations must be tested using your project credentials.
- Parent-child permissions depend on the existing parent_children schema and its RLS policies; review them in Supabase before production use.
- VULORA AI integration remains pending official API documentation.
- No fabricated learning statistics or AI responses are used by the new modules.

FILES
- index.html / app.js / styles.css: application source
- V17-Supabase-Migration.sql: new personal learning tables and RLS
- V15-Supabase-Migration.sql: retained previous migration
- README-V17.txt: this guide
- manifest.webmanifest / service-worker.js: PWA configuration
