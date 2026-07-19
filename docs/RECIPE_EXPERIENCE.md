# Experiencia de recetas

La acción principal es **Preparar una taza**. Después de elegir bolsa o café, la persona decide entre **Ir a la segura**, **Explorar** y **Crear o ajustar**.

```mermaid
flowchart TD
  A["¿Qué estás preparando hoy?"] --> B["Bolsa activa o café"]
  B --> C["Ir a la segura"]
  B --> D["Explorar"]
  B --> E["Crear o ajustar"]
  C --> F["Compatibilidad y BrewPlan"]
  D --> F
  E --> G["Constructor y versión publicada"]
  G --> F
  F --> H["BrewPrint"]
  H --> I["Resultado y evaluación"]
  I --> J["Guardar intento, repetir, actualizar o crear variante"]
```

La interfaz usa receta, versión, variante, historial, preparación y resultado. No expone vocabulario de desarrollo. No existen controles para micrófono, cámara, Bluetooth, IA, marketplace o pagos.
