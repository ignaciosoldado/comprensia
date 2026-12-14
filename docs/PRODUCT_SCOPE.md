# Alcance de producto (P0 / P1 / P2) — Comprensia

## P0 (Implementado en esta versión)
- **Comprensia Audit (`/audit`)**: análisis de URL pública con protección SSRF (esquema, DNS, bloqueo IP privada y redirecciones), parser Cheerio, `axe-core` sobre DOM estático (JSDOM sin ejecución de scripts), separación de estados y exportación HTML/Markdown/CSV/JSON.
- **Comprensia Language (`/language`)**: métricas deterministas de legibilidad y claridad en español e inglés, detector de jerga y siglas, editor de antes/después con verificación automática de invariantes (números, fechas, porcentajes, plazos) y respaldo determinista cuando no hay clave de IA configurada.
- **Comprensia Access Lab (`/access`)**: preferencias reales en cliente (tamaño, interlineado, interletreado, tipografías legibles incluidas Atkinson Hyperlegible y Lexend, alto contraste, guía de lectura y síntesis de voz Web Speech API) más calculadora exacta de ratio de contraste WCAG.
- **Comprensia Impact (`/impact`)**: Comprensia Index experimental (`E 20%`, `S 50%`, `G 30%`) con compuerta estricta de datos insuficientes (`Unavailable`) y simulador de ahorro por optimización de transferencia en bytes.
- **Comprensia Governance (`/governance`)**: revisión de transparencia en consentimientos y cancelaciones sin atribuir intencionalidad, más registro de gobernanza de IA (Reglamento UE 2024/1689).
- **Comprensia Standards (`/standards`)**: registro normativo (WCAG 2.2, EN 301 549, Directiva 2016/2102, Directiva 2019/882, Ley 11/2023, Real Decreto 707/2026) y cuestionario orientativo de aplicabilidad.
- **Demo Day EOI Málaga (`/demo`, `/demoday`, `/pilot`)**: modo presentación offline en 60 segundos, agenda oficial del evento, resumen económico de la Memoria 5.0 y formulario de solicitud de piloto con descarga JSON.

## P1 (Tras validación con las primeras entidades)
- Autenticación multiusuario y persistencia en base de datos para proyectos guardados.
- Comparativa histórica de auditorías e índice de evolución tras correcciones.
- Rastreo controlado limitado al mismo origen (hasta 3-10 URLs representativas).

## P2 (Escala y agencias)
- Espacios de trabajo para agencias, API programática con clave, informes listos para entrega y registro estructurado de pruebas con usuarios reales.
