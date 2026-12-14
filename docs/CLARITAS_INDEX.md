# Metodología del Comprensia Index (`CLARITAS_INDEX.md`)

> Nota histórica: el documento de diseño preliminar utilizó el nombre de trabajo *Claritas Index*; tras la Memoria Empresarial Integral 5.0 (11 de diciembre de 2026), la marca y el indicador pasan a denominarse **Comprensia Index**.

## Ponderación experimental (0–100)
Cuando existen evidencias mínimas en las tres dimensiones, `calculateComprensiaIndex` (`src/shared/scoring.ts`) calcula:
- **E · Eficiencia y peso digital (20 %)**: evalúa el peso transferido en DOM estático y la carga de scripts de terceros sin afirmar equivalencias climáticas ficticias.
- **S · Comprensibilidad social y accesibilidad (50 %)**: combina los resultados deterministas de estructura/contraste/etiquetado y las métricas de claridad lingüística.
- **G · Gobernanza y transparencia comunicativa (30 %)**: evalúa ausencia de señales de confusión en consentimientos/cancelaciones, claridad de contacto y declaración de uso de IA.

## Regla estricta de datos insuficientes
Si faltan mediciones mínimas o alguna dimensión no cuenta con evidencia suficiente, el sistema **no inventa ni interpola ceros**: devuelve estado `Unavailable` (*Índice no disponible por evidencia insuficiente*), explicando qué comprobación falta para habilitar el cálculo.
