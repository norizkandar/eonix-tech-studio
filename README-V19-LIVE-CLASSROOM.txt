SMART ACADEMY V20.4 — LIVE CLASSROOM

The Live Classroom page is now wired to the existing LiveKit SDK, Supabase session and Cloudflare Worker token endpoint. See V20.4-LIVE-CLASS-SETUP.md for setup, keyboard shortcuts, RLS migration and the exact testing limitations.

Important: the project archive does not contain the hosted Supabase schema or Cloudflare Worker source. Run the migration only after checking whether live_classes already exists. Cross-device functionality must be manually verified with separate teacher/student accounts.


V20.4 ACTIVATION NOTE
The existing screenshot-matched interface is preserved. No page redesign, panel rearrangement, logo replacement, or theme override is included. The former PREVIEW pill is now driven by LiveKit connection events. Camera toggle: Alt+Shift+V. Teacher screen share toggle: Alt+Shift+S. Existing microphone control remains in place.

LiveKit two-account/two-device tests have not been performed in this environment. Hosted Supabase schema and Cloudflare Worker source were not available in the uploaded project, so review the migration assumptions and ensure the Worker enforces live status and participant authorization before production.
