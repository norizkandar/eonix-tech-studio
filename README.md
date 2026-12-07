# Smart Academy V20.4 — Design Restoration

## Release intent
V20.4 corrects the visual regression introduced by the V20.3 refinement layer. It restores the original V20.2 visual character while retaining the application source and functional modules from V20.3.

## Design approach
- The original `styles.css`, `console-v20-2.css`, and `live-classroom-v19.css` are retained.
- The V20.3 flattening layer is no longer loaded.
- `v20-4-design-restoration.css` restores intentional depth, the original purple/electric-blue brand treatment, premium button feedback, and restrained cyan focus details.
- Module layouts are not homogenized into a common card template.
- Existing JavaScript, Supabase configuration, SQL migrations, LiveKit integration, and VULORA AI integration are preserved.

## Run locally
Serve this folder from a local HTTP server (not `file://`) so service-worker and browser module behavior can work as expected. Configure the existing backend services using the supplied project configuration and deployment environment.

## Important
This is a source-level visual restoration. Live authentication, database policies, VULORA API calls, LiveKit media, and cross-device behavior still require staging tests against configured services. See `TESTING-REPORT.md`.
