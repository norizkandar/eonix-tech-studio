SMART ACADEMY V13 — ULTIMATE ENTERPRISE EDITION
EONIX TECH STUDIO

Included files
- index.html: original application shell + PWA metadata
- styles.css: original stylesheet + Deep Ocean/Cyan V13 design layer
- app.js: original application JavaScript preserved
- enhancements.js: additive command search (Ctrl+K / Cmd+K) and quick navigation
- manifest.webmanifest + service-worker.js: installable app metadata and static-shell offline fallback
- assets/smart-academy-mark.svg: app icon

Setup
1. Extract this ZIP into your project folder.
2. Replace the matching index.html, styles.css and app.js with these versions.
3. Keep all files/folders together; do not move enhancements.js, manifest.webmanifest, service-worker.js or assets.
4. Open the folder in VS Code and run with Live Server.
5. For GitHub Pages, upload the complete folder contents to the repository root.

Important
- Existing app.js was preserved byte-for-byte from the supplied source.
- Existing Supabase and LiveKit integrations remain in app.js.
- Search is local navigation search, not a database-wide search.
- Offline support caches only the static shell. Supabase, LiveKit, login and private data still require internet.
- AI tutor, payment provider/webhooks, institution-wide data and other backend-dependent features require separately configured services/schema; this package does not fake those integrations.
- Test authentication, roles, class workflows and LiveKit in your own Supabase project before production deployment.
