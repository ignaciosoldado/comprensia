# Arquitectura técnica — Comprensia

## Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons. Arquitectura modular por páginas (`/src/client/pages/*`), contexto de accesibilidad (`AccessContext`) e internacionalización (`I18nContext`).
- **Backend (`server.ts`)**: Express + Vite middleware en desarrollo. Expone endpoints `/api/v1/*` para auditoría segura de URLs, análisis y reescritura lingüística asistida por IA (cuando `GEMINI_API_KEY` está configurada en entorno servidor) y exportación de informes.
- **Lógica compartida determinista (`/src/shared/*`)**: funciones puras compartidas y testeadas por `node:test` para cálculo de contraste WCAG (`contrast.ts`), Comprensia Index y simulación de transferencia (`scoring.ts`), métricas lingüísticas e invariantes (`languageMetrics.ts`), y aplicabilidad normativa (`standards.ts`).

## Flujo de auditoría segura (`/api/v1/audit/url`)
1. Validación estricta del cuerpo mediante `zod`.
2. Validación de URL y prevención SSRF en `src/server/ssrf.ts` (solo HTTP/HTTPS públicos, resolución DNS previa, rechazo de rangos privados/reservados IPv4 e IPv6, control de cada salto de redirección hasta un máximo de 3, límite de tiempo y límite de descarga de 2 MB).
3. Análisis estático con Cheerio + JSDOM (`scripts` desactivados) + `axe-core` (sin evaluar reglas dependientes de renderizado CSS computado como `color-contrast` en DOM estático).
4. Clasificación explícita de cada comprobación (`measured-pass`, `measured-fail`, `heuristic-flag`, `manual-review-required`, `not-evaluated`).

## Aislamiento de claves y contenido no confiable
- `GEMINI_API_KEY` solo se lee en `src/server/geminiService.ts`. Nunca se envía ni expone al navegador.
- El texto enviado al modelo se encapsula en delimitadores `<UNTRUSTED_CONTENT>` y la salida se valida con `zod` y un verificador determinista de invariantes antes de mostrarse.
