# Auditoría de la experiencia de recetas

## Estado encontrado

| Superficie | Existía | Decisión |
|---|---|---|
| `CafeLog` | Registro de preparación, receta en texto, derivación y preferida | Se conserva como registro social heredado. |
| `Recipe` / `RecipeVersion` | Modelo inicial y una preparación desde versión | Se amplía manteniendo `parameters` para compatibilidad. |
| `RecipeReplication` | Modelo y reglas básicas | Se vincula obligatoriamente a un `BrewAttempt` del usuario. |
| `BrewAttempt` | Modelo estructurado y adaptador de CafeLog | Se usa como ejecución real; no genera versión. |
| BrewPrint | Protocolo, sesión, eventos, curvas y persistencia | Se integra desde pasos estructurados y BrewPlan. |
| Bolsas activas | Inventario, peso, estados y CafeLog preferido | Se añaden receta y versión preferidas sin borrar referencias antiguas. |
| Cafés/lotes | `coffees`, `coffeeLots`, catálogo y fichas comunitarias | Son la base de coincidencia exacta y relacionada. |
| Equipo | `equipment` y `userEquipment` mínimos | Se amplía `userEquipment`; `equipment` se conserva como catálogo heredado. |
| Guardados | Cafés y CafeLogs | Se conservan y se añade `savedRecipes`. |
| Navegación | Preparación desde CafeLog y rutas BrewPrint | Se mantienen; se añaden `/recetas*` y `/mi-cafelog/*`. |
| Reglas/índices | Cobertura parcial de recetas | Se amplían de forma aditiva. |
| Pruebas/seed | Dominio, rules, BrewPrint y seed inicial de una receta | Se agregan dominio de recetas, reglas y escenarios comunitarios. |

## Incompleto o duplicado

- `CafeLog.recipeText/pours` y `RecipeVersion.steps` representan protocolos con distinta precisión. El adaptador preserva el texto y marca ausencias; no se elimina el original.
- `equipment` y `equipmentCatalog` pueden coexistir durante la transición. No se migran IDs sin una correspondencia demostrable.
- Las recetas antiguas guardaban la mayor parte del protocolo dentro de `parameters`; el lector admite ambos formatos.
- Los likes y comentarios se mantienen como señales sociales, pero no alimentan calidad, evidencia ni ranking.

## Migración no destructiva

`legacyRecipeToRecipe()` y `legacyRecipeToRecipeVersion()` usan IDs determinísticos `legacy-<cafeLogId>`, `dataOrigin: legacy` y `missingFields`. `npm run migrate:recipes -- --input=... --dry-run` produce un plan auditable y nunca elimina CafeLogs.

## Regresión protegida

Se conservan las rutas anteriores de CafeLogs, comunidad, cafés, experimentos, BrewPrint, analítica y administración. Las nuevas rutas se cargan de forma diferida y no sustituyen colecciones existentes.
