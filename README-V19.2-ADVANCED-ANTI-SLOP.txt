SMART ACADEMY V19.2 — ADVANCED ANTI-SLOP
================================================

This is an incremental code-level upgrade of the supplied Smart Academy V19 Live Classroom ZIP. Existing application structure, Supabase client setup, navigation, SQL migration files, learning features, assets, and original project files are retained.

VERSION 19.2 CHANGES
--------------------
- Updated app title, cache-busting asset versions, and service-worker shell cache name.
- Isolated Live Classroom browser storage by authenticated user ID (guest preview is isolated separately).
- Added defensive normalization for persisted Live Classroom data: unexpected shapes, invalid message objects, oversized fields, invalid dates, and malformed JSON are handled without rendering unsafe values.
- Preserved safe text rendering for messages and notes (textContent / escaped template content).
- Added explicit browser-storage failure feedback for local messages, notes, and preferences.
- Added tracked timers and cleanup when the Live Classroom renderer runs again, reducing stale timeout work after navigation/rerender.
- Removed the empty microphone click handler; microphone remains disabled until a real media room is connected.
- Added required input and autocomplete behavior to the local chat composer.
- Retained preview labels and truthful disconnected-state messaging.

OFFICIAL BRAND
--------------
SMART ACADEMY
BEYOND THE GRADE
POWERED BY VULORA AI

VULORA AI remains an independent brand. This project does not describe it as a subsidiary of Eonix Tech Studio.

FUNCTIONAL IN THIS PACKAGE
--------------------------
- Existing application navigation and routes (as present in source).
- Existing Supabase authentication/database integrations (subject to configured project access and database policies).
- Live Classroom preview layout and responsive styles.
- Local-only chat composer and question filter.
- Local reaction animation.
- Local raise-hand preference.
- Local follow-class preference.
- Local lesson notes.
- Copy classroom page URL when browser clipboard permission is available.
- Connection requirements information panel.
- Per-account local data separation for Live Classroom preferences/messages/notes.

NOT CONNECTED / REQUIRES BACKEND WORK
-------------------------------------
- Live audio/video publishing and receiving.
- LiveKit room join and server-issued participant tokens.
- Real class selection and teacher host controls in the live stage.
- Realtime class chat, shared notes, synchronized hand raises/reactions/follow state.
- Actual audience/online participant count.
- Push notifications and cross-device synchronization for these Live Classroom preview actions.

SECURITY NOTES
-------------
- The Supabase publishable/anon key in browser code is expected to be public; enforce authorization with Supabase Row Level Security. Never put service-role keys or LiveKit API secrets in frontend files.
- A frontend-only package cannot establish that deployed RLS policies are correct. Review policies against the existing SQL migrations and actual Supabase schema before deployment.
- The local preview key is namespaced by the authenticated user ID. Browser storage is not a substitute for server-side authorization and can be cleared or modified by the user.

TESTING
-------
Static checks and packaging are documented in V19.2-ANTI-SLOP-AUDIT.txt. No live multi-account deployment, authenticated browser session, actual LiveKit stream, or production Supabase policy test is claimed by this ZIP upgrade.
