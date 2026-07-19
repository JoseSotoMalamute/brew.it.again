# Fuentes de medición BrewPrint

```mermaid
classDiagram
  class BrewMeasurementSource {
    +initialize(context)
    +start()
    +pause()
    +resume()
    +stop()
    +subscribe(listener)
    +dispose()
  }
  BrewMeasurementSource <|-- TimerOnlyMeasurementSource
  BrewMeasurementSource <|-- ManualScaleMeasurementSource
  BrewMeasurementSource <|.. AudioEstimatedMeasurementSource
  note for AudioEstimatedMeasurementSource "Contrato futuro; no implementado ni visible"
```

## Implementaciones activas

- `timer_only`: timing discreto; sin masa, caudal ni detección automática.
- `manual_scale`: timing y checkpoints confirmados; permite reconstrucción y caudal medio por segmento.

`createMeasurementSource()` acepta solo esos dos valores. Audio, visión, Bluetooth e híbrido lanzan `MeasurementSourceNotImplementedError`; no existen clases falsas, permisos ni controles visibles.

## Capacidades

Ninguna fuente de Fase 1 declara masa continua, pour detection automática o incertidumbre estimada. `manual_scale` declara checkpoints y cálculo de flujo medio, siempre con fuente explícita `manual_scale_checkpoint`.
