SMART ACADEMY V20 — FULL UPGRADE
================================

BASELINE
--------
Incremental upgrade of the supplied SMART-ACADEMY-V19.2-ADVANCED-ANTI-SLOP.zip.
The existing application, Supabase client setup, roles, SQL migrations, learning modules,
Live Classroom preview, assets and V16 historical backup are retained.

V20 IMPLEMENTED CHANGES
-----------------------
1. Added a Personal Study Planner (study-planner-v20.js).
   - Add study tasks with optional subject, due date and priority.
   - Mark tasks complete/incomplete.
   - Filter all, active and completed tasks.
   - Delete tasks.
   - Defensive local data normalization and bounded task count (100).
   - Uses textContent for user-provided content; no user HTML injection.
   - Explicitly labelled DEVICE ONLY; no claim of Supabase sync.
   - Namespaced local storage by authenticated user ID; guest preview isolated.
2. Exposed a read-only current-user-ID accessor from app.js for local feature namespacing.
   No access token, email, profile data or credentials are exposed through this accessor.
3. Focus Mode completed-session counter is now namespaced by authenticated user ID.
4. Updated app title, asset cache-busting versions, manifest and service-worker shell cache.
5. Preserved the V19.2 Live Classroom truthful preview/disconnected-state labels.

IMPORTANT EXISTING LIMITATIONS
------------------------------
- Live Classroom remains a preview until the secure LiveKit token endpoint, room workflow,
  audio/video permissions and real participant presence are implemented and tested.
- Supabase authentication and database functionality depend on the owner's configured
  Supabase project and deployed schema/RLS policies.
- VULORA AI integration remains pending official API documentation; no API endpoint or
  credentials were invented.
- Study Planner tasks and Focus Mode session counts are browser-local and do not sync
  between devices. Browser storage can be cleared by the user or browser.

SETUP
-----
1. Extract SMART-ACADEMY-V20-FULL.zip.
2. Open the project folder in VS Code.
3. Serve the folder through a local web server (for example, VS Code Live Server) or deploy
   to the same static hosting setup used by the previous version.
4. Ensure the existing Supabase URL and publishable/anon key are correctly configured in
   app.js. Never place Supabase service-role keys or LiveKit API secrets in frontend files.
5. Sign in and use the Study Planner and Focus Mode controls.

TESTING
-------
Static JavaScript syntax checks and ZIP integrity checks were run during packaging.
No live Supabase authentication, deployed RLS, browser end-to-end, mobile device, or LiveKit
stream test is claimed by this package.


V20.1 ADDENDUM — VULORA AI ASSISTANT
------------------------------------
See README-V20.1-VULORA-AI-INTEGRATION.txt for setup, CORS, deployment and security limitations.
