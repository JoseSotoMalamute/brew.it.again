# Modelo de preparación

`BrewAttempt` separa identidad, receta/linaje, parámetros, equipamiento, agua, contexto temporal, mediciones, percepción y procedencia. Los campos avanzados son opcionales; una preparación rápida continúa siendo válida.

```mermaid
flowchart LR
  A["CafeLog heredado"] -->|"adaptador sin inventar datos"| B["BrewAttempt legacy"]
  C["Registro rápido"] --> D["BrewAttempt nativo"]
  E["Registro completo"] --> D
  F["Registro medido"] --> D
  B --> G["Analítica pura"]
  D --> G
```

Las unidades están en el nombre de campo. TDS se almacena como porcentaje, no fracción. Los valores calculados son regenerables y nunca sustituyen a los datos crudos.

```mermaid
flowchart LR
  I1["Intento 1"] --> I2["Intento 2"]
  I2 --> I3["Intento 3"]
  I3 --> C["Receta candidata"]
  C --> R["Repetición"]
  R --> E["Estable para este contexto"]
```
