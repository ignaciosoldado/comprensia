# Metodología lingüística y control de invariantes — Comprensia

## Marco de referencia
Inspirado en los principios de la norma **ISO 24495-1** (Lenguaje Claro: relevante, localizable, comprensible y utilizable) y en criterios de estructuración de **Lectura Fácil** (UNE 153101 EX como referencia metodológica para revisión humana).

## Métricas deterministas (`src/shared/languageMetrics.ts`)
- Conteo de palabras, frases y longitud media de oración.
- Proporción de oraciones largas (> 25 palabras).
- Índice de legibilidad adaptado al español (basado en longitud de palabra y oración; etiquetado como orientativo, nunca como certificación).
- Detección de siglas sin expandir en primera aparición, locuciones burocráticas/juridicistas frecuentes y voces impersonales o pasivas complejas.

## Control automático de invariantes
Al transformar un texto administrativo o contractual, simplificar no puede significar alterar obligaciones ni derechos. Por ello `verifyLanguageInvariants` verifica:
- Importes monetarios (`€`, `EUR`), porcentajes (`%`) y cifras clave.
- Fechas numéricas y meses expresados en texto.
- Condiciones temporales o plazos críticos (`días`, `meses`, `antes de`, `hasta`).

Si un borrador omite o modifica alguno de estos elementos, la interfaz muestra una advertencia visible antes de que la persona editora apruebe el texto.
