# BrewPrint

BrewPrint convierte una preparación en una huella temporal reproducible. La receta aporta la trayectoria objetivo; `BrewSession` conserva la ejecución y `generateBrewPrint()` deriva curvas, diferencias y métricas recalculables.

## Flujo de producto

```mermaid
flowchart LR
  A["CafeLog o RecipeVersion"] --> B["Preflight: café, bolsa, modo y señales"]
  B --> C["CafeLog Live"]
  C --> D["BrewSession y eventos discretos"]
  D --> E["BrewPrint derivado"]
  E --> F["CafeLog sensorial prellenado"]
  E --> G["Repetir o crear variante"]
```

## Proveniencia

- Objetivo: tiempos y masas declarados por la receta.
- Medido: tiempo transcurrido por reloj monotónico del navegador.
- Confirmado manualmente: botones de etapa y checkpoints leídos por la persona en una balanza convencional.
- Reconstruido: línea recta entre dos o más checkpoints manuales.
- Calculado: errores, adherencias y caudal medio por segmento.
- No disponible: masa observada en `timer_only`, masa continua, caudal instantáneo e inferencias sensoriales.

La interfaz nunca etiqueta una reconstrucción como medición continua ni una masa objetivo como masa actual.
