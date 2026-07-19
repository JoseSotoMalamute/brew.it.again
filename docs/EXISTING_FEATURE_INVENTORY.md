# Inventario funcional existente

Auditoría del repositorio del 15-07-2026. La línea base tenía 23 pruebas unitarias/reglas en verde, build productivo correcto y dos advertencias no bloqueantes de Fast Refresh.

## Rutas y clasificación

| Ruta                                                      | Función real                                                            | Decisión                                           |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------- |
| `/`, `/login`, `/onboarding`                              | Portada, Google Auth y alta de perfil/preferencias                      | Se integra en la nueva experiencia                 |
| `/inicio`                                                 | Bolsas, siguiente preparación, resumen, comunidad, misión y exploración | Se amplía y reordena                               |
| `/explorar`, `/cafes/:coffeeId`, `/tostadores/:roasterId` | Catálogo, filtros, ficha y tostador                                     | Se conserva; la ficha se ampliará como laboratorio |
| `/mis-cafes`, `/cafes/:coffeeId/editar`                   | Alta de café, detección simple de duplicado, miniatura y bolsa          | Requiere adaptación compatible a lote concreto     |
| `/registrar`, `/resultados/:logId`, `/preparar/:logId`    | Registro rápido/avanzado, resultado y preparación guiada                | Se integra; `cafeLogs` tendrá lector heredado      |
| `/bolsas/:bagId`, `/experimentos`                         | Viaje de calibración y comparación A/B                                  | Se amplía con diff y comparabilidad versionados    |
| `/comunidad`, `/usuarios/:username`, `/mi-perfil*`        | Feed, perfil, paladar, contribuciones y preferencias                    | Se mantiene como función secundaria y se amplía    |
| `/guardados`, `/ajustes`                                  | Guardados, PWA, privacidad e imágenes Spark                             | Se conserva sin cambios                            |
| `/admin*`                                                 | Moderación de cafés y reportes con auditoría                            | Se conserva sin cambios                            |
| `/docs`, `/metodologia`                                   | Explicación actual y metodología analítica pública                      | `/docs` se conserva; `/metodologia` es nueva       |

## Datos, servicios y flujos

- `users`, `userPrivate`, `userPreferences`: perfiles públicos, privacidad y paladar. **Se conservan**.
- `coffees`, `roasters`: catálogo y fichas. **Se conservan**; `coffeeLots` es una ampliación no destructiva.
- `cafeLogs`: registros históricos y linaje por `parentCafeLogId/rootCafeLogId`. **No se migra destructivamente**.
- `activeBags`, `preferredRecipeHistory`, `experiments`: bolsa, receta preferida, comparación A/B. **Se integran**.
- `follows`, `likes`, `comments`, `savedCoffees`, `savedCafeLogs`, `reactions`: comunidad. **Se conservan**; likes no son evidencia.
- `reports`, `admins`, `moderationEvents`: administración y moderación. **Se conservan**.
- `missions`, `badges`, `tastingCircles`, `circleParticipants`: aparecen en seed o experiencia, pero no cuentan con servicios/reglas completos. **Están incompletas y deben terminarse antes de exposición adicional**.
- Nuevas colecciones compatibles: `coffeeLots`, `brewAttempts`, `recipes`, `recipeVersions`, `recipeReplications`, `brewIssues`, `issueProposals`, `equipment`, `userEquipment`, `analysisMethodVersions`.

## Componentes, hooks y dependencias

La app usa `AppLayout`, `Page`, tarjetas de café/registro, barras sensoriales y controles UI locales. No existe una biblioteca externa de gráficos ni debe añadirse para la primera fase. El acceso remoto está centralizado principalmente en `src/services/data.ts`; TanStack Query aporta caché sin listeners globales. Las dependencias coinciden con React, TypeScript, Vite, Router, Tailwind, Firebase, Zod, RHF, Vitest, RTL y Playwright.

## Deuda y protección

- `src/lib/lab.ts` mezclaba varios cálculos; se mantiene por compatibilidad mientras `src/analytics` asume métodos nuevos versionados.
- La detección de duplicados actual usa nombre, tostador y mes; debe ampliarse con identidad de lote antes de crear `coffeeLots` desde UI.
- El seed contiene datos de gamificación/círculos sin flujo completo; no se eliminan ni se presentan como terminados.
- La migración se diseña con dry-run, plan auditable e idempotencia por `legacyCafeLogId`; no borra originales.
- Hosting usa dos targets clásicos y Firestore; no hay Functions, Storage, SQL ni backend privado.
