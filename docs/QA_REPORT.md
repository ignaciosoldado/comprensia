# QA Report — Comprensia (2026-12-11)

## Release Verdict
- **Status**: **DEMO-READY WITH DOCUMENTED LIMITATIONS**
- **Host target**: `ignaciosoldado.eu` & EOI Málaga XV Edition Demo Day (`Polo Digital Málaga`, Feb 12, 10:00–14:00).

## Verified Checks
1. **TypeScript (`npm run lint` / `tsc --noEmit`)**: Passed (0 errors).
2. **Production Build (`npm run build` / `vite build`)**: Passed.
3. **Automated Tests (`tsx --test tests/unit/*.test.ts tests/integration/*.test.ts`)**: 13/13 passing:
   - SSRF syntax, private IPs, DNS rebinding, redirect blocking.
   - Headless Chromium CDP engine capturing `#999999` on `#FFFFFF` = `2.85:1`, `<button style="width:14px;height:14px">`, missing `<label>`, Tab focus stops, and JPEG screenshot.
   - `Fernández-Huerta` & `INFLESZ` >= 40-word gate; neurodiversity pragmatic ambiguity & intercultural convention screening; HR barrier screening (non-profiling).
   - `LocalDiskStore` atomic write/read reload persistence across `createApp` instances.
   - Completeness assertion across all 27 European language dictionaries (24 EU official + `ca`, `gl`, `eu`).
4. **Live Browser Verification (Playwright CLI)**:
   - Desktop `1440×900` and Mobile `390×844`: 0 console errors, 0 horizontal overflow (`scrollWidth - innerWidth === 0`).
   - Verified Spanish default (`/`) and live switching to Greek (`el`).
   - Verified Bottom-Left Floating Accessibility Drawer (`Alt+A`), `/audit` Chromium self-check with live rendered screenshot, `/language` pragmatic/intercultural screening, and `/projects` Before/After comparison.

## Known Unverified / Pending Areas
- Non-ES/EN UI translations (25 European languages) remain flagged `machine-generated-pending-review` awaiting native reviewer verification.
- Authenticated user flows, multi-step CAPTCHAs, and assistive screen-reader user testing (NVDA/JAWS/VoiceOver with external participants) are outside automated reach and explicitly labelled pending human validation.
