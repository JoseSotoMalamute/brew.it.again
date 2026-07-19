# Linaje de variantes

```mermaid
flowchart TD
  R["Receta raíz"] --> A["Variante con menor temperatura"]
  A --> A1["v1"]
  A --> A2["v2"]
  R --> B["Adaptación para AeroPress"]
  R --> C["Adaptación para otro molino"]
```

Cada variante guarda `rootRecipeId`, `parentRecipeId`, `forkedFromRecipeId` y `forkedFromVersionId`. El árbol se reconstruye con consultas limitadas; no se incrusta dentro de un documento. Los ciclos se ignoran defensivamente en la visualización.
