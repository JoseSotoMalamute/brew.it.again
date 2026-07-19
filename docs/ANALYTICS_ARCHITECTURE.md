# Arquitectura analítica

```mermaid
flowchart LR
  S["Datos fuente limitados"] --> V["Validación y calidad"]
  V --> P["Comparación pareada"]
  V --> C["Resumen por usuario"]
  P --> E["Evidencia"]
  C --> E
  E --> I["Interpretación por plantillas"]
  I --> U["Vista clara"]
  I --> T["Vista técnica y trazabilidad"]
```

`src/analytics` no depende de React ni Firestore. Sus funciones reciben arrays u objetos, son puras y determinísticas. Los métodos iniciales son `paired-comparison-v1`, `community-profile-v1`, `recipe-reproducibility-v1`, `evidence-classification-v1` y `data-quality-v1`.
