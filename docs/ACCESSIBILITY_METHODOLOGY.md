# Metodología de accesibilidad técnica y lectura — Comprensia

## Separación estricta de alcances
1. **Hechos medidos en DOM estático (`measured-pass` / `measured-fail`)**:
   - Idioma declarado en `<html lang>`, título de página, presencia de `<main>`, jerarquía de encabezados, texto alternativo en imágenes, etiquetas asociadas a controles de formulario y reglas estáticas de `axe-core` (WCAG 2.2 A/AA compatibles con JSDOM).
2. **Banderas heurísticas (`heuristic-flag`)**:
   - Enlaces con textos genéricos (*"clic aquí"*, *"ver más"*), densidad excesiva de enlaces o párrafos muy extensos sin subtítulos.
3. **Revisión humana obligatoria (`manual-review-required`)**:
   - Flujo real de foco por teclado, mensajes dinámicos de error, contenido multimedia/subtítulos, comprensión cognitiva real con personas usuarias y contraste visual tras carga de estilos externos.
4. **No evaluado (`not-evaluated`)**:
   - Estados autenticados, contenido generado únicamente tras ejecución de JavaScript complejo o archivos PDF/ofimáticos enlazados.

## Comprensia Access Lab y calculadora WCAG
El laboratorio de lectura aplica ajustes reales CSS al entorno de trabajo (escala tipográfica, interlineado, interletreado, fuentes de alta legibilidad como Atkinson Hyperlegible y Lexend, modo oscuro y alto contraste, guía de lectura horizontal y lectura en voz alta del navegador). La calculadora de contraste implementa las fórmulas oficiales de luminancia relativa de WCAG 2.2 para validar combinaciones de color con precisión matemática.
