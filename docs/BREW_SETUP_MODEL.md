# Configuraciones rápidas

```mermaid
flowchart TD
  S["BrewSetup · V60 en casa"] --> D["Dripper"]
  S --> G["Molino"]
  S --> B["Balanza"]
  S --> K["Hervidor"]
  S --> F["Filtro"]
  S --> X["Equipos adicionales · máximo 12"]
```

Una configuración pertenece a un usuario, método y nombre. `isDefaultForMethod` permite proponerla automáticamente en adaptación/preflight; la persona puede cambiarla antes de comenzar. No se copian equipos completos dentro del setup: se guardan referencias.
