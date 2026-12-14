# Threat Model — Comprensia (P0)

| Threat | Asset | Attack Vector | Likelihood | Impact | Mitigation | Residual Risk |
|---|---|---|---|---|---|---|
| SSRF / Internal Network Scan | Server runtime & internal metadata | User submits `127.0.0.1`, `169.254.169.254`, private CIDRs, octal/hex IP | High | Critical | `validateUrlSyntax` + `isPrivateOrReservedIp` + IPv4-mapped IPv6 decoding + scheme allowlist (`http`/`https`) | Low |
| DNS Rebinding & Malicious Redirect | Internal services | Host resolves to public IP first, redirects or rebinds to `10.0.0.0/8` | Medium | High | `validatePublicDestination` resolves DNS before request and re-validates every manual redirect hop (max 5) | Low-Medium |
| Prompt Injection | Gemini editorial output | Untrusted webpage embeds instructions to ignore rules or leak secrets | High | Medium | `<UNTRUSTED_CONTENT>` data isolation, system prompt forbids executing content commands, no tools enabled, Zod output schema | Low |
| XSS / Unsafe HTML Rendering | Browser DOM & user session | Malicious scripts in audited HTML | Medium | High | HTML parsed server-side by Cheerio/JSDOM without script execution; React text bindings only; HTML exports escape entities | Low |
| API Key Leakage | `GEMINI_API_KEY` | Bundling secrets in client code | Medium | Critical | SDK imported and called exclusively in `src/server/geminiService.ts`; zero secrets in `VITE_*` | Very Low |
| Denial of Service (Oversized HTML / Slowloris) | Server availability | Target serves 500 MB response or hangs | Medium | Medium | 8s `AbortController` timeout, 1.5 MB streaming byte cutoff, per-IP rate limiting (15/min) | Low |
| Insecure Exports (CSV Formula / HTML Injection) | Downloaded report consumer | Target title contains `<script>` | Low | Medium | Entity escaping in HTML exporter; strict JSON/Markdown formatting | Low |
| Dependency Compromise | Node/Vite packages | Malicious transitive update | Low | High | Minimal dependencies (`zod`, `cheerio`, `axe-core`, `jsdom`, `@google/genai`), lockfile tracked | Low |
