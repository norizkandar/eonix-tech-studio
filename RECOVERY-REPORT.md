# Smart Academy — Original Project Recovery Report

## Recovery decision

The recovered source is the original **Smart Academy V20.4 Parent Direct V1** project. The supplied archive contains the full V20.4 application and an embedded **V16 Original Backup**. The second V20.4 ZIP uploaded for this recovery is byte-for-byte identical to the earlier V20.4 archive; it is not an additional independent version.

The previously generated V21 scaffold was not used as a source and is not included.

## Source comparison

| Source | Evidence | Recovery decision |
|---|---|---|
| V16 Original Backup (embedded ZIP) | 13 files; includes `index.html`, `app.js`, `styles.css`, `enhancements.js`, `focus-mode.js`, service worker, manifest and logo | Retained intact inside the recovered project as historical fallback |
| V20.4 Parent Direct V1 | 56 files; includes a larger `app.js`, expanded styles and modules for Live Classroom, VULORA AI Console, Study Planner, Parent Monitoring, account-type security, migrations and setup/test notes | Selected as the most complete supplied source |

V20.4's `app.js`, `index.html`, and `styles.css` are larger than their V16 counterparts. V20.4 also adds dedicated modules and documentation absent from the embedded V16 archive. This supports selecting V20.4 as the best available source among the archives actually supplied; it does not prove that no later or separate original ZIP contains additional functionality.

## Original application files preserved

- `app.js`
- `index.html`
- `styles.css`
- `enhancements.js`
- `focus-mode.js`
- `study-planner-v20.js`
- `live-classroom-v19.js` and its stylesheet
- `console-v20-2.js` and its stylesheet
- Parent monitoring, mobile responsive, theme and design restoration styles
- `service-worker.js`, web manifest, logo asset
- Original SQL migration files, README files, changelogs, integration guides and V16 backup ZIP

No generic React/Vite replacement, new product architecture, or new product version was introduced.

## Repair applied

The original service-worker shell did not include two local stylesheets loaded by `index.html`:
- `mobile-responsive-v204.css`
- `parent-monitoring-v204.css`

Both were added to the offline shell. The cache name was advanced to a recovery-specific cache identifier so existing browsers will install the corrected shell. No application module, role logic, database query, or design stylesheet was rewritten.

## Supabase and security preservation

- The existing Supabase project URL remains in the original application source.
- The original browser-side public key/configuration remains as supplied; no service-role key was added.
- No Supabase migration was executed.
- No remote database, account, table, or user data was accessed or changed.
- Several supplied SQL migrations intentionally drop and recreate named RLS policies. They must be reviewed against the live schema and policy definitions before anyone runs them. This recovery did not apply or silently modify those migrations.
- The project documentation identifies the expected Student default role and approval workflow for Teacher/Parent access.

## Version/source limitation

Only one distinct V20.4 archive was supplied in this recovery turn; it was uploaded twice with identical SHA-256 content. The archive itself contains a V16 backup and V20.4 version notes referring to intermediate releases, but does not contain independent full ZIPs for V17–V20.3. Therefore a complete byte-level comparison of every intermediate release is not possible from the available materials.

## Result

This folder is the recovered original V20.4 source with a narrow service-worker offline-cache repair. It is a source recovery and static repair package, not a claim of production certification.
