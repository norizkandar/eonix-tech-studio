SMART ACADEMY V14 — PROFESSIONAL MESSENGER EDITION
EONIX TECH STUDIO

PACKAGE FILES
- index.html
- styles.css
- app.js
- README-V14.txt

WHAT IS UPDATED
- Professional Deep Ocean + Cyan visual system, with dark and light theme tokens.
- Redesigned Messages interface inspired by familiar messenger usability: searchable contacts, conversation list, clean message bubbles, date separators, responsive mobile conversation view.
- More restrained surfaces, borders, typography, spacing and controls across existing pages.
- Existing authentication, role handling, learning modules, dashboard workflows, Supabase client setup and LiveKit integration are retained from the supplied source.

INSTALLATION
1. Back up the current Smart Academy project folder.
2. Extract this ZIP into a new folder.
3. Replace index.html, styles.css and app.js in your working project with these files.
4. Keep any other existing assets/config files that your project already uses.
5. Open the folder in VS Code and run Live Server.
6. Sign in and test each role and the Messages page.

MESSAGING NOTES
- Contact lookup uses profiles (id, full_name, role).
- Messages use the existing chat_messages table (sender_id, receiver_id, message, created_at).
- Existing Supabase Row Level Security must permit only the intended participants to read and send messages.
- Search is client-side over the contacts already returned by the profiles query.
- This edition does not claim realtime sync, read receipts, typing indicators, attachments, voice/video calls or push notifications.
- Attachments control is intentionally disabled because no storage workflow was supplied.

TEST STATUS
- JavaScript syntax validation is required before delivery.
- Package integrity is checked after ZIP creation.
- This package has not been connected to or end-to-end tested against your live Supabase/LiveKit project. Verify login, each role, class features and messaging with authorized test accounts before publishing.
