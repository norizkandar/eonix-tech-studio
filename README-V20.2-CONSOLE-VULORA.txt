SMART ACADEMY V20.2 — CONSOLE SYSTEM + VULORA AI
=================================================

WHAT CHANGED
------------
- Added Console to student, teacher and parent primary navigation.
- Console has internal Overview, VULORA AI Assistant, AI Connection,
  Conversation History and AI Preferences sections.
- Moved the VULORA assistant out of the old floating widget and into Console.
- Study Planner remains a separate feature and its script is unchanged.
- Added Fast / Quality mode selection using the exact mode values already
  sent by V20.1 to VULORA AI (`fast` and `quality`).
- Chat uses the existing V20.1 VULORA endpoint contract:
  GET /api/status
  POST /api/chat with message, history, mode, assistant_type=study,
  provider=auto and document_context.
- Supports streamed SSE tokens, retries, copy response, new chat, rename,
  delete with confirmation, clear conversation and local conversation history.
- Conversation storage is namespaced by the existing Smart Academy user ID
  accessor. This remains browser/device-local and is not Supabase-synced.
- API endpoint is configurable in Console and stored in local browser storage.
- API keys are never requested by the frontend and must remain server-side.

PRESERVED
---------
- Existing app.js pages, role dashboards and Supabase authentication code.
- Existing database schema and migrations (no database migration required).
- Study Planner and other feature modules.
- Independent VULORA AI branding and the "POWERED BY VULORA AI" attribution.

IMPORTANT INTEGRATION LIMITS
----------------------------
The V20.1 archive includes VULORA integration notes, not the VULORA backend
source or official API specification. It documents /api/status and /api/chat,
but does not provide a formal provider/model catalog, authentication contract,
or per-user authorization/rate-limit mechanism.

Consequently:
- The Console displays provider/model details only when /api/status returns
  those fields. It does not fabricate provider/model names or availability.
- Fast and Quality are forwarded using the V20.1 API's existing mode values.
  Whether they map to different configured models is controlled by VULORA AI.
- No provider dropdown is presented because the supplied API contract does not
  define a provider-discovery endpoint or supported-provider schema.
- Connection state can only be verified against the live endpoint at runtime.
- The existing V20.1 browser-to-VULORA direct call architecture remains.
  CORS is not authentication. For public production deployment, VULORA should
  add an authenticated server-side proxy, authorization and durable rate limits.
- Streaming is parsed from the SSE `data:` events used by V20.1.

CONFIGURATION
-------------
1. Deploy the existing VULORA AI service and confirm its /api/status endpoint.
2. In Smart Academy > Console > AI Connection, set the API base URL if it
   differs from https://vulora-ai-2.onrender.com.
3. Ensure VULORA CORS allows the exact Smart Academy website origin.
4. Keep Gemini/Ollama/other provider secrets in VULORA server environment only.
5. Open Console > AI Connection > Test connection.
6. Send a test message in VULORA AI Assistant and test both modes.

TEST REPORT
-----------
Static checks performed for this package:
- Source archive extracted and key V20.1 integration files inspected.
- Existing VULORA /api/status and /api/chat request/stream contract reused.
- Console route and navigation entries added.
- Legacy floating VULORA widget script removed from page loading.
- Study Planner script reference preserved.
- Service worker cache version and shell assets updated.
- JavaScript syntax checks and ZIP integrity check are performed during build.

Not verified in this environment:
- Live Render availability, CORS, provider credentials, quotas or real AI reply.
- Supabase sign-in against the user's live Supabase project.
- Browser end-to-end interaction on physical mobile devices.
- Production authentication/rate limiting for direct VULORA API access.

No feature above is marked as live-provider verified unless tested against the
deployed VULORA service. A deployment-time test is still required.
