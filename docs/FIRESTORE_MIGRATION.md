# Migración Firestore

```mermaid
flowchart TD
  A["Export lógico cafeLogs"] --> B["Dry-run"]
  B --> C{"¿Existe legacyCafeLogId?"}
  C -->|"sí"| D["Skip idempotente"]
  C -->|"no"| E["Plan de BrewAttempt"]
  E --> F["Revisión y confirmación"]
  F --> G["Importación controlada"]
  G --> H["Lectores antiguo y nuevo"]
  H --> I["Rollback: retirar destinos del plan"]
```

`legacyCafeLogToBrewAttempt()` copia únicamente campos existentes, marca `source/dataOrigin: legacy`, `dataCompleteness: basic`, `schemaVersion: 1` y conserva `legacyCafeLogId`. `npm run migrate:cafelogs -- --input=export.json --dry-run` produce un plan auditable; `--confirm` cambia su estado a plan confirmado. El importador productivo debe consumir solo ese plan tras respaldo y nunca elimina `cafeLogs`.
