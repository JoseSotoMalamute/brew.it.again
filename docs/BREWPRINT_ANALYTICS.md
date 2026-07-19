# Analítica BrewPrint

Versión vigente: `brewprint-phase1-v1`. Las tolerancias viven en `src/config/brewPrintThresholds.ts`.

## Curvas

`buildTargetBrewCurve()` interpola linealmente cada vertido entre su masa inicial/final y mantiene masa constante durante espera o drawdown. No modela absorción, retención ni bebida final.

`buildObservedBrewCurve()` devuelve `null` en `timer_only`. En `manual_scale`, exige al menos dos checkpoints y los une linealmente. Su fuente es `manual_reconstruction`.

## Adherencia temporal

Para cada inicio con objetivo y observación:

```text
stepScore = max(0, 1 - abs(actualStart - targetStart) / tolerance)
temporalAdherencePercent = mean(stepScore) * 100
```

Tolerancias iniciales: vertido/bloom 5 s, drawdown 8 s, otras etapas 10 s; fin 5–10 s, duración 8 s y total 15 s. Se muestran además errores de inicio, fin y duración sin ocultar la fórmula.

## Masa y caudal

Solo se calculan con checkpoints manuales reales:

```text
massScore = max(0, 1 - abs(actualMass - targetMass) / 5 g)
averageFlow = deltaMass / deltaTime
```

El resultado es “caudal medio estimado entre checkpoints”, nunca caudal instantáneo. Tiempo y masa se presentan separados; no existe adherencia general en `timer_only`.

## Comparación anterior

```mermaid
flowchart TD
  A["Sesión actual"] --> B{"Misma bolsa activa"}
  B -->|sí| C{"Misma receta y versión"}
  B -->|no disponible| D["Mismo usuario y método"]
  C --> E["Última sesión completada"]
  D --> E
  E --> F["Deltas descriptivos, sin causalidad sensorial"]
```
