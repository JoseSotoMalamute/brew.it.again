# Adaptación y BrewPlan

```mermaid
flowchart LR
  V["RecipeVersion"] --> C["Comparar equipo"]
  C --> P["BrewPlan"]
  P --> BP["BrewPrint"]
  BP --> A["BrewAttempt"]
  A --> Q{"¿Conservar cambios?"}
  Q -->|No| S["Solo intento"]
  Q -->|Receta propia| NV["Nueva versión"]
  Q -->|Receta ajena| VR["Nueva variante"]
```

Compatibilidad: exacta, compatible, sustitución, desconocida o incompatible. El BrewPlan guarda mapeos, overrides y pasos adaptados; nunca actualiza la receta fuente y puede descartarse. Solo una decisión explícita crea versión o variante.
