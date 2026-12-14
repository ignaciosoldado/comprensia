# Build status

## Implemented and tested
- Core shared deterministic engines: WCAG contrast (`src/shared/contrast.ts`), Comprensia Index missing-data & transfer math (`src/shared/scoring.ts`), linguistic heuristics & invariant checks (`src/shared/languageMetrics.ts`), standards registry & legal applicability questionnaire (`src/shared/standards.ts`).
- Server SSRF & DNS rebinding protection (`src/server/ssrf.ts`) and deterministic HTML + `axe-core` audit engine (`src/server/auditEngine.ts`).
- Offline Demo Day fixtures (`src/shared/demoFixtures.ts`) and `/demo` presentation route.

## Implemented but not fully tested
- Live external URL auditing across arbitrary third-party domains (depends on external site availability and network egress).
- Server-side Gemini AI-assisted rewriting (`src/server/geminiService.ts`) when `GEMINI_API_KEY` is configured in runtime secrets (deterministic fallback is verified).

## Partially implemented
- 27-locale i18n architecture (`src/client/i18n/locales.ts`): complete author-drafted dictionaries for `es` and `en`, navigation/hero core coverage for `fr`, `de`, `it`, `pt`, `ca`, `gl`, `eu`, and technical fallback to `en` for remaining EU official languages pending native human review.

## Blocked by environment
- Full headless browser rendering of *arbitrary third-party URLs* inside the audit API is kept static-only (`JSDOM` + `axe-core`) in P0 to avoid spawning heavy browser processes on untrusted user URLs inside the applet container.

## Planned (P1 / P2)
- Durable multi-tenant authentication and database persistence.
- Controlled same-origin multi-page crawling and scheduled monitoring.
- Participatory user-testing ledger persistence and agency white-label exports.

## Known risks
- Static HTML audit cannot measure client-side SPA DOM or computed CSS contrast from external stylesheets; this limitation is explicitly displayed in every report under "No evaluado".
- Pricing (49 € / 149 € and SaaS hypotheses) has not yet been market-validated.

## Last verification
- Verified via `node:test` unit suite, `tsc --noEmit`, `vite build`, and live Chromium inspection (`playwright-cli`) on `http://localhost:3000`.
