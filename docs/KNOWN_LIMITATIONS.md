# Known Limitations — Comprensia

1. **Automated vs. Human Assessment**: Headless Chromium + `axe-core` + deterministic metrics capture measurable technical and syntactic barriers (computed CSS contrast, Tab stops, overflow, HTML tags, target sizes, Spanish `Fernández-Huerta` readability). They do **not** test real assistive screen-reader comprehension, emotional friction, or `UNE 153101:2018 EX` Easy-to-Read validation, which require human testers.
2. **Authentication & Protected Flows**: Public URL fetching cannot audit pages behind login screens, multi-factor authentication, interactive CAPTCHAs, or live payment checkouts.
3. **25 Non-ES/EN UI Localisations**: Machine-assisted translations for the 25 EU/co-official locales outside Spanish and English carry an explicit `machine-generated-pending-review` status until reviewed by native speakers.
4. **Optional Gemini AI Assistance**: Generative rewrites run server-side only when `GEMINI_API_KEY` is configured and non-placeholder; without it, deterministic rule-based rewrites handle offline fallback gracefully.
5. **Pre-Commercial Evidence Status**: Financial scenarios and initial tariffs (49 € / 149 €) are unvalidated hypotheses (`0` paid customers, `0` accepted pilots, `0` completed user tests).
6. **External Email Dispatch**: Pilot registration writes persistently to local disk (`.comprensia-data/store.json`) and exports JSON; automated outbound email notifications are intentionally unconfigured until production mail credentials are connected.
