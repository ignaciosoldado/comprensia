# Preguntas del Jurado — Respuestas de Rigor (Comprensia)

Cada respuesta distingue explícitamente entre **evidencia verificada**, **hipótesis comercial** y **plan futuro**.

### 1. ¿Qué problema resolvéis?
- **Evidencia**: Una web puede superar comprobaciones básicas o estar publicada y seguir bloqueando la comprensión de requisitos, plazos y trámites mediante jerga administrativa, bajo contraste y formularios mal etiquetados.
- **Hipótesis**: Organizaciones sociales y equipos con presupuesto limitado necesitan un diagnóstico compacto y priorizado que su equipo o proveedor web pueda aplicar sin contratar grandes consultoras.

### 2. ¿Por qué ahora?
- **Evidencia**: El **Real Decreto 707/2026** de accesibilidad cognitiva (BOE 3 de septiembre de 2026) entra en vigor el **2 de enero de 2027** en España, sumándose a la Ley 11/2023 y al RD 1112/2018 dentro de sus respectivos ámbitos.
- **Cautela**: La normativa por sí sola no garantiza compras; por eso validamos disposición a pagar mediante pilotos y presupuestos reales.

### 3. ¿Por qué no usar ChatGPT o axe gratis?
- **Evidencia**: ChatGPT reescribe texto sin control sistemático de invariantes ni contexto web; `axe-core` detecta barreras técnicas en el DOM pero no evalúa lenguaje claro, densidad administrativa ni transparencia de bajas.
- **Propuesta**: Comprensia integra comprobación determinista (`axe-core`, contraste, bytes), análisis lingüístico con preservación de invariantes y revisión humana trazable en un entregable único.

### 4. ¿Garantiza Comprensia el cumplimiento legal o la Lectura Fácil?
- **Evidencia**: No. Ninguna herramienta automática puede certificar conformidad WCAG ni sustituir la validación de Lectura Fácil con personas destinatarias (UNE 153101:2018 EX). Todo borrador exige revisión humana y la entidad titular conserva la responsabilidad final.

### 5. ¿Qué funciona hoy y qué falta por construir?
- **Funciona hoy (P0)**: Analizador seguro de URL pública (con protección SSRF y `axe-core` estático), editor de lenguaje claro con verificación de invariantes y respaldo offline, laboratorio de lectura y contraste WCAG, calculadora de transferencia digital, mapa normativo y modo Demo Day reproducible sin internet.
- **Pendiente (P1)**: Cuentas multiusuario, persistencia duradera en base de datos, rastreo multipágina programado, pilotos reales firmados y pruebas antes/después con usuarios.

### 6. ¿Qué tracción real tenéis hoy?
- **Evidencia honesta**: Fase precomercial. **0 clientes de pago, 0 pilotos aceptados todavía**. Contamos con la Memoria Empresarial 5.0, prototipo P0 verificable y **11 organizaciones identificadas en Málaga** con borradores listos para solicitar conversaciones de descubrimiento y hasta 5 pilotos sin coste.

### 7. ¿Cómo protegéis los datos y evitáis errores de IA?
- **Evidencia**: El texto externo se trata como dato no fiable aislado en delimitadores; las métricas de contraste, bytes y conteos son 100% deterministas (el sistema funciona incluso sin clave de IA); la respuesta de IA se valida por esquema JSON y se contrasta frente a fechas, cifras y negaciones originales.
