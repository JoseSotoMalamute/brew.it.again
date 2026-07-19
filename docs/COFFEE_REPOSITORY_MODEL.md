# Modelo de repositorio de café

```mermaid
erDiagram
  COFFEE ||--o{ COFFEE_LOT : "tiene ediciones"
  COFFEE_LOT ||--o{ ACTIVE_BAG : "se compra como"
  ACTIVE_BAG ||--o{ BREW_ATTEMPT : "agrupa intentos"
  COFFEE_LOT ||--o{ RECIPE : "documenta recetas"
  RECIPE ||--o{ RECIPE_VERSION : "versiona"
  RECIPE_VERSION ||--o{ RECIPE_REPLICATION : "se replica"
```

`Coffee` sigue representando el producto/catalogación existente. `CoffeeLot` identifica una edición suficientemente específica por tostador, nombre normalizado, origen, productor/finca, proceso, variedad, cosecha y código. Dos productos con igual nombre no se fusionan automáticamente. La UI debe mostrar coincidencias potenciales antes de crear un lote.
