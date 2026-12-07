# SMART ACADEMY V20.4 — Design Restoration Audit

## Compared source versions
- V20.2 archive: original visual baseline (36 ZIP entries).
- V20.3 archive: same main `styles.css`, `app.js`, Console styles/logic, Live Classroom styles/logic and Study Planner logic as V20.2; it added a final `v20-3-refinement.css` override and changed HTML/cache references.
- V20.4: starts from V20.3, preserves its source and integrations, and corrects the visual regression at the stylesheet layer.

## Confirmed cause of the V20.3 visual regression
The V20.3 refinement layer explicitly:
- removed the body's background image;
- removed splash pseudo-elements and splash animation;
- disabled shadows on the logo/brand orb;
- disabled primary button shadows;
- reduced card depth and motion transitions.

These changes were too broad. They suppressed existing visual design rather than selectively removing generic patterns.

## V20.4 correction
- Stops loading the V20.3 flattening stylesheet.
- Retains the original V20.2 design system and all feature-specific CSS.
- Adds a targeted restoration layer for splash depth, brand orb lighting, primary action feedback, selective surface depth, and accessible focus treatment.
- Keeps the original purple/electric-blue visual identity; cyan is an accent rather than a palette replacement.
- Does not redesign every page or invent new features.
- Preserves app.js, console-v20-2.js, study-planner-v20.js, live-classroom-v19.js, Supabase SQL migrations, environment template, and existing configuration.

## Scope limits
This is a stylesheet restoration and release packaging task, not a full visual redesign of every individual screen. A browser-based before/after review on the deployed application is still needed to judge every role-specific screen and responsive breakpoint.
