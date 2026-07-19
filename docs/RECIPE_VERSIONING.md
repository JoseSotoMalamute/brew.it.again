# Versionado de recetas

```mermaid
flowchart LR
  A["Preparación evaluada"] --> B["Receta experimental"]
  B --> C["Versión 1 inmutable"]
  C --> D["Versión 2 inmutable"]
  D --> E["Receta candidata"]
  E --> F["Repetición o réplica"]
  F --> G["Estable para autor y contexto"]
```

`Recipe` contiene identidad, objetivo, estado y puntero de versión actual. `RecipeVersion` conserva parámetros y motivo del cambio; no admite actualizaciones. Volver a una versión significa seleccionarla o crear otra versión basada en ella, no reescribir historial.

Convención visible: un parámetro menor incrementa `1.0 → 1.1`, un cambio estructural `1.x → 2.0` y una corrección textual `2.0 → 2.0.r1`. La fuente de verdad es `versionNumber`; `versionLabel` es una etiqueta comprensible.

El diff cubre dosis, agua, ratio, temperatura, tiempo, pasos y equipo. Crear una versión requiere resumen; motivo y efecto esperado/observado son opcionales.

```mermaid
flowchart LR
  V["Versión publicada"] --> P["Probar esta receta"]
  P --> X{"¿Exacta o adaptada?"}
  X --> A["Réplica exacta"]
  X --> B["Adaptación"]
  A --> M["Métricas por usuario"]
  B --> M
```

```mermaid
flowchart TD
  I["Problema de taza"] --> P1["Propuesta A"]
  I --> P2["Propuesta B"]
  P1 --> T1["Preparación vinculada"]
  P2 --> T2["Preparación vinculada"]
  T1 --> O["Resultado y evidencia"]
  T2 --> O
```

```mermaid
flowchart TD
  R["Receta raíz"] --> A["Variante propia"]
  R --> B["Adaptación comunitaria"]
  A --> A1["Versión A1"]
  A --> A2["Versión A2"]
```
