# Seguridad — Comprensia

## Modelo de controles implementados
1. **Prevención de SSRF (`src/server/ssrf.ts`)**:
   - Solo se permiten esquemas `http:` y `https:`.
   - Bloqueo de `localhost`, `.local`, `.internal`, direcciones IP literales privadas y credenciales embebidas (`user:pass@host`).
   - Resolución DNS previa comprobando cada IP frente a rangos loopback, RFC1918, CGNAT, link-local (incluido `169.254.169.254` metadata), ULA (`fc00::/7`) e IPv4-mapped IPv6 (`::ffff:...`).
   - Redirecciones desactivadas a nivel automático (`redirect: 'manual'`) y revalidadas en cada salto (máximo 3).
   - Tiempo máximo de respuesta (8 s) y tope estricto de lectura de cuerpo (2 MB).
2. **Aislamiento de HTML externo**:
   - El HTML recuperado de terceros nunca se inyecta con `dangerouslySetInnerHTML` en la interfaz ni ejecuta JavaScript en JSDOM.
   - Las exportaciones HTML escapan todas las cadenas dinámicas y restringen enlaces externos al prefijo `http(s)://`.
3. **Validación y cabeceras HTTP**:
   - Validación de entrada mediante `zod` en todos los endpoints `POST /api/v1/*`.
   - Límite de frecuencia (rate limiting) en memoria para proteger los endpoints de auditoría e IA.
   - Cabeceras defensivas (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `CSP`).
4. **Secretos**:
   - `GEMINI_API_KEY` reside exclusivamente en servidor. En ausencia de clave válida, el módulo lingüístico usa el motor determinista local sin fallos ni exposición de errores internos.
