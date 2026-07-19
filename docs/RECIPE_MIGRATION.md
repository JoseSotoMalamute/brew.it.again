# Migración de recetas heredadas

1. Exportar CafeLogs y destinos actuales a JSON.
2. Ejecutar `npm run migrate:recipes -- --input=export.json --dry-run`.
3. Revisar `recipe-migration-plan.json`, especialmente `missingFields`.
4. Ejecutar con `--confirm` para producir un plan confirmado. El script deliberadamente no escribe Firestore: la importación debe usar ese plan auditable.

IDs determinísticos hacen la operación idempotente. Los CafeLogs originales nunca se borran. `dataOrigin: legacy` y `missingFields` evitan inventar objetivo, pasos, lote o equipo ausentes.
