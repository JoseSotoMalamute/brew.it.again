# Modelo de datos de recetas

```mermaid
flowchart LR
  R["Recipe · identidad mutable"] --> V["RecipeVersion · publicada e inmutable"]
  V --> P["BrewPlan · adaptación temporal"]
  P --> BP["BrewPrint · ejecución"]
  BP --> A["BrewAttempt · resultado"]
  A --> RR["RecipeReplication"]
  A --> E["RecipeEvaluation"]
```

Colecciones nuevas o ampliadas: `recipes`, `recipeVersions`, `brewPlans`, `recipeReplications`, `recipeEvaluations`, `savedRecipes`, `equipmentCatalog`, `userEquipment` y `brewSetups`. `coffeeLots`, `activeBags`, `brewAttempts`, `brewSessions`, `users`, `coffees` y `roasters` se conservan.

No se guardan árboles, seguidores, replicaciones o historiales en arrays crecientes. Las métricas derivadas se pueden recalcular desde intentos, réplicas y evaluaciones.
