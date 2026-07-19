# Modelo de seguridad

- Propiedad: cada persona crea y lee sus datos privados; nadie escribe en nombre de otra.
- Inmutabilidad: preparaciones publicadas y versiones de receta no se editan.
- Catálogo: la comunidad solo crea estados no verificados; solo administración verifica.
- Referencias: reglas comprueban bolsa, preparación, receta o problema cuando la operación lo permite.
- Validación: estados, rangos, listas, textos, timestamps y `schemaVersion` están acotados.
- Métricas: no existe una colección global editable por clientes como fuente de verdad.
- Moderación: `admins`, reportes y eventos actuales se conservan.

```mermaid
flowchart LR
  U["Usuario"] -->|"propio"| A["Borrador"]
  A -->|"publica"| P["Preparación inmutable"]
  P --> R["Réplica de otro usuario"]
  R --> M["Métrica recalculable"]
  AD["Administrador"] --> C["Verificación y moderación"]
```
