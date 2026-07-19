# Modelo de datos BrewPrint

## Separación de responsabilidades

`BrewProtocol` es el protocolo ejecutable e inmutable para una sesión. `BrewSession` contiene identidad, estado, snapshot y eventos. `BrewPrint` es una vista derivada; no reemplaza las fuentes.

```mermaid
flowchart LR
  A["RecipeVersion"] -->|adapter| B["BrewProtocol"]
  B -->|snapshot| C["BrewSession"]
  C -->|generateBrewPrint| D["BrewPrint"]
  D -->|sessionId y resumen| E["CafeLog / BrewAttempt"]
```

## Persistencia Firestore

- `brewSessions/{sessionId}`: metadatos, snapshot, estado, `eventCount` y resumen derivado opcional.
- `brewSessions/{sessionId}/events/{0..63}`: eventos discretos, ordenados por `eventIndex`.
- El subdocumento numerado permite que Security Rules valide cada tipo, masa, tiempo y un máximo real de 64 slots.
- El dominio React reconstruye el array `events` al leer la sesión.

Los IDs de evento son determinísticos durante reintentos; `appendBrewSessionEvent` deduplica por ID. Una sesión típica debe permanecer bajo 30 eventos.

## Trazabilidad

`BrewSession.cafeLogId` o `brewAttemptId` enlaza evaluación y ejecución. El CafeLog conserva percepción y resultado; la sesión conserva ritmo, checkpoints y drawdown. No se duplican arrays completos.
