# Plan BrewPrint Fase 2

Fase 2 no está implementada. No se solicita micrófono, no se captura audio y no se exponen controles experimentales.

```mermaid
flowchart LR
  A["Micrófono con permiso explícito"] --> B["Procesamiento local efímero"]
  B --> C["Detección de inicio/fin"]
  C --> D["Eventos BrewMeasurementEvent"]
  D --> E["Corrección manual"]
  E --> F["BrewSession"]
  B -. "sin grabaciones" .-> X["Audio descartado"]
```

## Principios

1. Procesar localmente y no almacenar grabaciones.
2. Emitir el mismo contrato de eventos que las fuentes manuales.
3. Guardar incertidumbre y permitir corrección.
4. No presentar estimación como medición.
5. Calibrar el kettle con checkpoints reales antes de estimar masa.
6. Mantener fallback manual completo y apagado total.

Una futura `AudioEstimatedMeasurementSource` podrá añadirse al factory sin cambiar curvas ni sesión, pero solo cuando exista una implementación funcional y pruebas de error/incertidumbre.
