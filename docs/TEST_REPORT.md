# Automated Test Report — Comprensia

Command executed:
`npx --yes tsx --test tests/unit/*.test.ts tests/integration/*.test.ts`

Summary:
- **Unit tests (`tests/unit/core.test.ts`)**: 11/11 passed.
  - SSRF URL syntax, alternate IP formats (`0177.0.0.1`, `0x7f000001`, `2130706433`), DNS rebinding, redirect-to-private rejection.
  - WCAG luminance, RGB-to-HEX CSS conversion, `2.85:1` fail detection.
  - Experimental `Comprensia Index` `< 40%` coverage refusal & byte transfer scenario math.
  - `Fernández-Huerta` / `INFLESZ` `< 40` words null gate vs valid score on >= 40 Spanish prose.
  - Pragmatic ambiguity (`requiresAuthorClarification`), intercultural checks (`04/05/2026`, `DNI`/`BOE`), HR non-profiling barrier screening, invariant preservation.
  - `LocalDiskStore` atomic write & cross-instance reload.
  - 27/27 European locale dictionary completeness verification (`es`, `en`, `fr`, `de`, `it`, `pt`, `bg`, `hr`, `cs`, `da`, `nl`, `et`, `fi`, `el`, `hu`, `ga`, `lv`, `lt`, `mt`, `pl`, `ro`, `sk`, `sl`, `sv`, `ca`, `gl`, `eu`).
- **Integration tests (`tests/integration/api.test.ts`)**: 2/2 passed.
  - Full Express API lifecycle (`health`, SSRF block in rendered mode, `upload` audit, `projects` + `attach` + `PATCH` triage persisted across fresh `createApp` reload, Before/After `compare`, `user-tests` consent/anonymisation validation, `language/analyse`, HTML/CSV exports).
  - Live headless Chromium CDP fixture run measuring `#999999` on `#FFFFFF` = `2.85:1`, `<button style="width:14px;height:14px">`, unlabelled inputs, keyboard Tab stops, and JPEG screenshot capture.
