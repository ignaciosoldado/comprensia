# Metodología de sostenibilidad digital (ESG) — Comprensia Impact

## Política anti-greenwashing
Comprensia **no** convierte bytes transferidos en afirmaciones sin fundamento como *"gramos de CO₂ por árbol plantado"* ni vende certificados climáticos. El módulo de sostenibilidad se limita a magnitudes técnicas reproducibles:

1. **Peso transferido documentado**: bytes de HTML inicial, recursos referenciados detectables en DOM estático y conteo de scripts externos de terceros.
2. **Simulador de ahorro de transferencia (`simulateTransferSavings`)**: modela escenarios claros de reducción de carga (por ejemplo, compresión de imágenes, reducción de scripts de terceros) expresados en kilobytes ahorrados y porcentaje de reducción por cada 1.000 visitas estimadas.
3. **Referencia explícita de alcance**: los datos reflejan la carga estática observada en la respuesta analizada; la ejecución real de red en navegador (SPA/medios en streaming) requiere auditoría de campo adicional.
