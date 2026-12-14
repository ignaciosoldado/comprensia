# Gobernanza de IA y transparencia (Reglamento UE 2024/1689)

## Uso acotado de IA generativa
Comprensia separa estrictamente el diagnóstico determinista de la asistencia editorial:
- **Auditoría web, contraste WCAG y Comprensia Index**: 100% deterministas (sin IA).
- **Comprensia Language**: la detección de frases largas, siglas y jerga es determinista. La IA (solo en servidor mediante `@google/genai`) únicamente propone borradores alternativos en lenguaje claro o llano cuando el usuario lo solicita explícitamente.

## Salvaguardas frente a alucinaciones y riesgos
1. **Aislamiento de entrada**: el texto analizado se envuelve en `<UNTRUSTED_CONTENT>` para mitigar inyección de instrucciones.
2. **Validación estructural**: respuesta JSON estructurada validada por `zod`.
3. **Control determinista de invariantes (`verifyLanguageInvariants`)**: compara números, importes en euros/porcentajes, fechas y plazos entre el texto original y la propuesta antes de mostrarla, alertando si se perdió o alteró un dato crítico.
4. **Respaldo sin conexión**: si la clave de API no está disponible o falla la llamada, `deterministicClearRewrite` genera una propuesta estructurada trazable indicando explícitamente la ausencia de modelo generativo.
5. **Revisión humana obligatoria**: ninguna propuesta lingüística se publica automáticamente; siempre exige revisión y validación editorial de la entidad responsable.
