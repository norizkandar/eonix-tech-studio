SMART ACADEMY V20.1 — VULORA AI ASSISTANT INTEGRATION
=======================================================

WHAT WAS ADDED
--------------
- Floating VULORA AI assistant available across Smart Academy pages.
- Study-focused assistant mode using the existing VULORA AI /api/chat stream.
- Fast and Quality response modes.
- Quick prompts: Explain a topic, Create a quiz, Study plan.
- Streaming text responses.
- Connection status check through /api/status.
- Configurable VULORA server URL in the assistant's Connection settings.
- Conversation history stored locally and namespaced by the authenticated
  Smart Academy user ID (guest data uses a separate local scope).
- Clear conversation control.
- Responsive desktop and mobile panel.
- The VULORA AI brand remains independent; Smart Academy displays
  "POWERED BY VULORA AI".

BACKEND REQUIREMENT
-------------------
The supplied VULORA-AI-V0.8.1-INTEGRATION.zip contains the matching CORS
allowlist patch and study assistant system instructions.

Default API URL in the Smart Academy widget:
https://vulora-ai-2.onrender.com

This is the previously configured VULORA AI Render service URL. If the service
URL changes, update it under VULORA AI > Connection settings in Smart Academy.

RENDER DEPLOYMENT
-----------------
1. Deploy the updated VULORA AI V0.8.1 source to the existing VULORA Render service.
2. Keep GEMINI_API_KEY and any other provider credentials in Render Environment.
3. Set CORS_ALLOWED_ORIGINS to the exact Smart Academy website origin.
   Default examples:
   https://norizkandar.github.io
   http://localhost:5500
   http://127.0.0.1:5500
   Separate multiple origins with commas. Do not include a path or trailing slash.
4. Preserve the existing Gunicorn start command:
   gunicorn app:app --workers 1 --threads 4 --timeout 300 --graceful-timeout 30
5. Redeploy and wait for the VULORA service to become live.

SMART ACADEMY TEST
------------------
1. Extract and serve this project through a local web server (for example Live Server).
2. Sign in to Smart Academy.
3. Open the VULORA AI floating button.
4. Check that the status says VULORA AI ready.
5. Send a simple learning question and confirm streamed text appears.
6. Test Fast and Quality modes.
7. Test on mobile width.

IMPORTANT SECURITY AND FUNCTIONAL LIMITATIONS
---------------------------------------------
- This frontend sends chat requests directly to the VULORA AI public service.
- CORS allowlisting controls browser origins; it is NOT authentication.
- This integration does not send Supabase access tokens to VULORA AI and does
  not expose Gemini/AI Horde/Ollama provider keys in Smart Academy.
- The VULORA /api/chat endpoint in this patch does not have durable rate limiting
  or per-user authorization. Anyone able to call the endpoint outside a browser
  may bypass CORS. Before broad public production use, add an authenticated,
  rate-limited server-side proxy or equivalent authorization.
- Chat history is device-local, not synchronized through Supabase.
- VULORA AI can only answer using the user prompt and conversation history; it
  cannot read Smart Academy grades, attendance, class records or database data.
- Actual AI availability depends on provider credentials, quotas, service health
  and the Render deployment. No live provider response is claimed by static checks.

TESTING
-------
JavaScript syntax, Python compilation and ZIP integrity are checked during
packaging. Live Render CORS, Gemini credentials, AI provider response and
browser end-to-end behaviour still require deployment-time testing.
