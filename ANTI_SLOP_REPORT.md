# Comprensia — Anti-AI-Slop & Autonomous Release Validation Report

Date: 2026-12-11
Classification: **DEMO-READY WITH DOCUMENTED PRE-COMMERCIAL BOUNDARIES**

## 1. Anti-AI-Slop Audit Summary
1. **Eliminated generic AI boilerplate & visual fluff**:
   - Removed `Sparkles` icon and generic promotional wording across editorial modules (`LanguagePage.tsx`).
   - Replaced card-soup in dense analytical interfaces with semantic `<table>` grids featuring `tabular-nums`, keyboard-accessible inline triage controls (`PATCH /api/v1/audits/:id/findings/:findingId`), and explicit copyable CSS/HTML remediation snippets (`AuditPage.tsx`, `ProjectsPage.tsx`).
   - Maintained strict 3-zone header layout (`Comprensia` — 5 non-wrapping navigation links — `Solicitar piloto`) + quiet utility bar (`Demo 60s`, `Normativa`, `Accesibilidad de lectura`, `Gobernanza`, 27-language switcher).
2. **Eliminated fabricated capabilities & ungrounded scores**:
   - Upgraded URL auditing from static-only HTML fetch to headless Chromium CDP inspection (`src/server/browserEngine.ts`) measuring real computed RGB CSS contrast ratios, live `axe-core` violations, 12-step keyboard Tab traversal, interactive target pixel bounds (`<24×24px`), 390px mobile overflow, `<video>`/`<audio>` captions/autoplay, `@media (prefers-reduced-motion)` rules, unlabelled form controls, external accessibility overlay detection, and viewport screenshot capture.
   - Enforced `>= 40` word minimum gate for `Fernández-Huerta` / `INFLESZ` Spanish readability calculations (`src/shared/languageMetrics.ts`).
   - Enforced explicit `< 40%` evidence-coverage rejection on the experimental `Comprensia Index` (`src/shared/scoring.ts`) so missing data never resolves to fake scores.
   - Localised deterministic fallback warnings so Spanish requests emit Spanish warnings cleanly.

## 2. Hardening & Security Verification
- **SSRF Protection (`src/server/ssrf.ts` & `src/server/browserEngine.ts`)**: Enforced across static fetch AND every Chromium subresource via CDP `Fetch.enable` / `Fetch.requestPaused`, rejecting private/loopback/link-local/metadata IP ranges and DNS rebinding.
- **Own-Origin Self-Check (`POST /api/v1/audits/self-check`)**: Hardcoded strictly to `http://127.0.0.1:${PORT}/` with explicit local origin allow-list.
- **Prompt Injection Framing (`src/server/geminiService.ts`)**: Encapsulates untrusted external page/user text in `<UNTRUSTED_CONTENT>` blocks with explicit ignore-directive instructions and deterministic rule-based fallback.
- **Atomic Disk Persistence (`src/server/storage.ts`)**: `.comprensia-data/store.json` uses `.tmp` + `renameSync`, capped at 40 non-fixture audits to avoid unbounded disk consumption.
- **Honest Commercial Framing (`EvidencePage`, `DemoDayPage`, `PilotPage`)**: Retains factual pre-commercial state (`0` paid customers, `0` accepted pilots, `0` user tests completed, `11` local prospect drafts not yet dispatched).

## 3. Verified vs. Experimental Boundaries
- **Verified deterministically / measured**: Static + Chromium CDP inspection, SSRF blocking, WCAG contrast math, HTML/MD/CSV/JSON exports, persistent local projects/triage/comparisons, all 27 locale UI dictionaries, build (`vite build`), TypeScript (`tsc --noEmit`), and 13/13 unit + integration tests.
- **Experimental / Human-reviewed required**: Optional Gemini editorial rewrites, `Comprensia Index` experimental weighting, 25 non-ES/EN UI machine translations (`machine-generated-pending-review`), and legal applicability screening (not legal advice).
