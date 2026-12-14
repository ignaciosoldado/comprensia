# Privacidad y minimización de datos — Comprensia

## Enfoque en fase P0
- **Sin cuentas obligatorias ni seguimiento invasivo**: el diagnóstico inicial, el editor de lenguaje, el laboratorio de lectura y el modo Demo funcionan sin registro, sin cookies publicitarias y sin analítica de terceros.
- **Almacenamiento local explícito**: únicamente las preferencias de lectura (tamaño de fuente, contraste, espaciado) y el idioma seleccionado se guardan en `localStorage` del navegador.
- **No persistencia silenciosa de textos ni auditorías en servidor**: los análisis ejecutados vía `/api/v1/audit/url` y `/api/v1/language/rewrite` se procesan en memoria para devolver el resultado de la sesión actual sin almacenarlos en base de datos ni crear perfiles de usuarios.
- **Formulario de piloto (`/pilot`)**: la solicitud de participación genera un borrador descargable en JSON y registra localmente la acción sin enviar datos a terceros no declarados.

## Base jurídica orientativa (RGPD)
Cuando el proyecto evolucione a cuentas persistentes (P1/P2), será necesario publicar política completa con responsable del tratamiento, plazos de supresión, acuerdo de encargo de tratamiento (DPA) cuando corresponda y registro de actividades de tratamiento.
