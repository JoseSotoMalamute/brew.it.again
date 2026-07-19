# Arquitectura social de brew.it.again()

## Alcance y decisiones rectoras

- URL canónica permanente: `https://brewitagain.web.app`.
- Proyecto Firebase: `cafelog-d5068`.
- Runtime actual: React 19 + TypeScript + Vite, Firebase Authentication, Cloud Firestore y Firebase Hosting clásico.
- Plan Firebase: Spark. No se añadieron Cloud Functions, Cloud Run, Storage ni otro backend con facturación.
- La capa social extiende usuarios, recetas, versiones, preparaciones, comentarios, reacciones, reportes, navegación y tarjetas compartibles existentes. No mantiene copias paralelas de esas entidades.
- El dominio sigue el ciclo `descubrir -> preparar -> registrar -> comparar -> versionar -> volver a preparar`; no incluye chat privado ni un muro social genérico.

## Arquitectura reutilizada

La implementación conserva las superficies existentes:

- Identidad: `users`, `userPrivate`, `userPreferences` y `AuthProvider`.
- Café e inventario: `coffees`, `coffeeLots`, `activeBags`.
- Registro: `cafeLogs`, `brewAttempts`, `brewSessions` y eventos de sesión.
- Recetas: `recipes`, `recipeVersions`, `recipeReplications` y `recipeEvaluations`. Los forks siguen usando `rootRecipeId`, `parentRecipeId`, `forkedFromRecipeId` y `forkedFromVersionId`, por lo que no sustituyen la autoría original.
- Equipo: `equipmentCatalog`, `userEquipment`, `brewSetups` y `brewPlans`.
- Comunidad: `comments`, `reactions`, `likes`, `follows`, `reports` y colecciones de guardados.
- UI: `AppLayout`, `Page`, `Card`, `Button`, `Field`, `Avatar`, `EmptyState`, rutas protegidas y TanStack Query.
- Compartir: `ShareButton`, `ShareEditor`, render de tarjeta, Web Share API y descarga de imagen. Las invitaciones agregan enlace, texto y QR sobre ese sistema.

Los tipos de `CafeLog`, `BrewAttempt` y recetas aceptan visibilidad `public`, `followers`, `friends` o `private`; las recetas conservan además el estado heredado `unlisted`.

## Modelo social

| Colección                              | ID e invariantes                                             | Uso                                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usernames`                            | `{usernameNormalizado}`; `ownerUid` único                    | Reserva transaccional, sin distinguir mayúsculas, para altas y cambios de username.                                                                                 |
| `follows`                              | `{followerId}_{followedUserId}`                              | Relación unilateral e idempotente; el documento contiene ambos nombres de campo compatibles, `followingId` y `followedUserId`.                                      |
| `friendRequests`                       | `{senderId}_{receiverId}`                                    | Solicitud dirigida con estados `pending`, `accepted`, `rejected` o `cancelled`.                                                                                     |
| `friendships`                          | ID de la solicitud aceptada                                  | Una sola amistad activa con `memberIds`; las reglas impiden crear la variante inversa contradictoria.                                                               |
| `blocks`                               | `{blockerId}_{blockedId}`                                    | Bloqueo dirigido. La creación se agrupa con la retirada de follows, solicitudes pendientes y amistad.                                                               |
| `socialRateLimits`                     | `{uid}_{action}`                                             | Ventana, contador y último ID de operación validados por reglas.                                                                                                    |
| `socialInvitations`                    | ID automático para interna; SHA-256 hexadecimal para externa | Invitaciones revocables, expirables y con límite de usos; solo exponen un snapshot público mínimo.                                                                  |
| `notifications`                        | `{recipientId}_{sourceType}_{sourceId}_{type}`               | Notificación accionable, navegable, marcable como leída e idempotente por fuente.                                                                                   |
| `socialActivities`                     | `{actorId}_{sourceType}_{sourceId}_{type}`                   | Actividad relevante y no privada, enlazada a su entidad real.                                                                                                       |
| `brewCollaborations`                   | ID automático                                                | Sesión sobre una receta/version base, anfitrión, participantes, visibilidad y estado.                                                                               |
| `brewCollaborations/{id}/participants` | `{uid}`                                                      | Snapshot de identidad, rol, aceptación, equipo, parámetros, evaluación y referencias a BrewSession/BrewAttempt. Cada resultado individual se conserva por separado. |

`comments`, `reactions` y `reports` no se duplicaron. Se ampliaron con destinos tipados (`cafeLog`, `brewAttempt`, `recipe` o `brewCollaboration`) y sus reglas comprueban la entidad y su propietario.

### Invariantes de relación

- Nadie puede seguirse, solicitarse amistad, invitarse o bloquearse a sí mismo.
- Follow, solicitud, bloqueo, reacción y notificación usan IDs deterministas para evitar duplicados.
- La aceptación de amistad actualiza la solicitud y crea la amistad en una única transacción.
- Solo el emisor cancela una solicitud pendiente; solo el receptor acepta o rechaza.
- Eliminar una amistad no borra recetas, preparaciones, comentarios ni genealogía histórica; cambia el acceso futuro a contenido `friends`.
- Los contadores de seguidores, seguidos y amigos se obtienen mediante agregaciones de Firestore. No existe un contador editable desde el cliente.

## Seguridad en Spark, sin Functions

Firestore Security Rules es la frontera de autorización. El cliente propone operaciones, pero las reglas verifican autenticación, identidad, estado previo, estado posterior, fuente, ID, esquema y `request.time`.

Las operaciones que afectan varios documentos usan transacciones o batches:

- solicitud + rate limit + notificación;
- aceptación + amistad + notificación;
- invitación + rate limit + notificación + participante invitado cuando corresponde;
- consumo de invitación + contador de usos + participante + notificación + actividad;
- comentario + rate limit + notificación;
- bloqueo + limpieza de relaciones;
- receta/versión o preparación publicada + actividad social.

Una notificación creada desde el navegador solo es válida si su ID es determinista y existe en la misma escritura una fuente admisible: solicitud, invitación, comentario, reacción o colaboración. Esto evita que un usuario cree notificaciones arbitrarias en nombre de otro sin incorporar Functions.

Límites aplicados por UID y validados en reglas:

- 20 solicitudes de amistad por hora.
- 50 invitaciones internas por día.
- 20 invitaciones externas por día.
- 10 comentarios por minuto.
- Invitación externa: entre 1 y 20 usos y expiración máxima de 30 días.
- Colaboración: hasta 12 participantes en el documento raíz.
- Reacciones: una por `usuario + destino + tipo`; borrar y volver a crear no genera duplicados simultáneos.

Esta solución es apropiada para el MVP en Spark, pero no reemplaza un backend para límites por IP/dispositivo, fan-out masivo, push notifications, tareas programadas, moderación automática, secretos o detección avanzada de abuso. Una migración futura a Blaze debe mantener las reglas como última barrera y mover esas tareas a código privilegiado.

## Privacidad, bloqueos y moderación

`canView(ownerUid, visibility)` centraliza la lectura de recetas, versiones, CafeLogs, BrewAttempts, comentarios, reacciones y actividad:

- `public` y `unlisted`: lectura pública, salvo bloqueo cuando hay sesión autenticada.
- `followers`: propietario o follower activo.
- `friends`: propietario o amistad activa.
- `private`: solo propietario, excepto acceso explícito de una colaboración.

Las colaboraciones se restringen a `friends` o `private`; pueden leer el anfitrión, participantes explícitos y, cuando la sesión lo permite, amistades del anfitrión. Inventario, preferencias y `userPrivate` conservan sus reglas privadas existentes.

Un bloqueo prevalece sobre follows, amistades, invitaciones, comentarios y contenido restringido. La operación elimina relaciones activas, pero conserva referencias históricas necesarias. La búsqueda social filtra ambos sentidos del bloqueo.

`invitationPrivacy` admite `everyone`, `followers`, `friends` o `nobody`, y las reglas lo aplican al crear invitaciones internas.

Los reportes nacen con `status: open`, motivo, descripción opcional y fecha. El cliente no puede resolver, editar ni borrar un reporte; solo un administrador puede actualizarlo y registrar eventos de moderación.

## Invitaciones externas y deep links

1. El navegador genera 32 bytes aleatorios y los codifica como base64url.
2. La URL usa el token crudo: `https://brewitagain.web.app/invite/{token}`.
3. Firestore guarda únicamente su SHA-256 en hexadecimal de 64 caracteres; ese hash también es el ID del documento.
4. El documento público contiene solo nombre/username del emisor, tipo, resumen opcional de receta y mensaje acotado. No contiene email, UID dentro del token ni el token crudo.
5. La landing calcula el hash, carga el snapshot mínimo y muestra estados inválido, expirado, revocado, utilizado o aceptado sin revelar otra información.
6. El token pendiente se conserva versionado en `localStorage` para sobrevivir login, registro, OAuth, recarga y reapertura. Se limpia después de aceptar.
7. El consumo es transaccional: impide aceptar dos veces con el mismo usuario y nunca supera `maxUses`; al aceptar se notifica al emisor.

El token es una credencial de capacidad: debe tratarse como secreto mientras esté activo. El hash evita que una lectura de Firestore revele enlaces utilizables, pero una persona que posea el enlace puede presentarlo hasta su expiración, revocación o agotamiento.

## Rutas

Firebase Hosting reescribe cualquier ruta al `index.html`, de modo que la SPA puede resolver una recarga directa.

| Ruta canónica de producto                  | Alias/uso                                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| `/comunidad?tab=activity                   | people                                                                                | friends | requests | invitations | notifications` | Hub autenticado; `/community` conserva alias. La comunidad pública existente sigue visible sin sesión. |
| `/invite/:token`                           | Landing pública de invitación.                                                        |
| `/usuarios/:username`                      | Perfil; alias `/users/:username`.                                                     |
| `/recetas/:recipeId`                       | Receta; alias `/recipes/:recipeId`.                                                   |
| `/recetas/:recipeId/versiones/:versionId`  | Versión; alias `/recipes/:recipeId/versions/:versionId`.                              |
| `/resultados/:logId`                       | Resultado existente. `/brews/:logId` es el deep link equivalente.                     |
| `/sesiones/nueva` y `/sesiones/:sessionId` | Crear/abrir preparación compartida; aliases `/sessions/new` y `/sessions/:sessionId`. |
| `/comparar/:comparisonId`                  | Comparación de una colaboración; alias `/compare/:comparisonId`.                      |
| `/notificaciones`                          | Redirige a la pestaña de notificaciones; alias `/notifications`.                      |

`Protected` conserva `location` al enviar a login. Además, login y onboarding priorizan el token de invitación pendiente para retomar el destino después de completar autenticación y perfil.

## Índices

`firestore.indexes.json` declara los índices compuestos de las consultas sociales:

- follows por follower/followed + fecha;
- solicitudes por sender/receiver + estado + fecha;
- amistades por `memberIds array-contains` + estado + fecha;
- bloqueos por blocker + fecha;
- invitaciones por inviter/recipient + estado + fecha;
- notificaciones por recipient, lectura y fecha;
- actividad por visibilidad o actor + visibilidad + fecha;
- comentarios y reacciones por tipo/destino + fecha;
- colaboraciones por host o `participantIds array-contains` + estado + fecha;
- collection group de participantes por usuario + estado + fecha.

La búsqueda por username/palabras usa índices simples automáticos y limita resultados. Cualquier enlace de creación de índice emitido por producción debe incorporarse al archivo antes del siguiente despliegue, no resolverse solo desde Console.

## Migración de perfiles

El script `scripts/migrate-social-profiles.ts` es deliberadamente offline y seguro:

```bash
npm run migrate:social-profiles -- \
  --input=exports/social-input.json \
  --output=exports/social-profile-migration-plan.json
```

Entrada esperada: `{ "users": [...], "usernames": [...] }`. El script:

- normaliza username y display name;
- calcula prefijos de búsqueda;
- propone la reserva única en `usernames`;
- aplica `invitationPrivacy: friends` cuando falta;
- detecta colisiones para resolución humana;
- marca `skip` cuando el resultado ya coincide, por lo que el plan es idempotente;
- no cambia recetas, preparaciones, visibilidad ni campos históricos.

Ni el modo normal ni `--confirm` escriben en Firestore: ambos generan un plan y reportan `productionWrites: 0`. No se debe crear ni ejecutar un aplicador de producción sin autorización explícita, export previo y revisión de todos los conflictos.

Rollback de una aplicación futura: usando el manifiesto exacto aplicado, eliminar solo reservas `usernames` creadas por esa corrida y retirar `displayNameNormalized`, `searchKeywords` e `invitationPrivacy` añadidos por ella. No borrar `username`, contenido ni registros históricos, y no retirar una reserva que ya tenga actividad posterior.

## Validación y despliegue

Validación local mínima:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:rules
```

Validación integrada con Emulator Suite:

```bash
npm run test:e2e:emulator
# o, para inspección manual:
npm run emulators
```

Comprobar al menos dos cuentas y una sesión anónima: follow/unfollow, solicitudes en ambos sentidos, amistad, bloqueo, búsqueda, invitación interna/externa, revocación/expiración/usos, continuidad tras login/onboarding, comentarios/reacciones, permisos de cada visibilidad, colaboración, resultados individuales, comparación y fork con genealogía.

Despliegue del conjunto configurado, sin Functions:

```bash
npm run build
npx --yes firebase-tools@14.27.0 deploy \
  --only firestore:rules,firestore:indexes,hosting \
  --project cafelog-d5068
```

Después del deploy:

- confirmar `200` y render SPA al recargar `/invite/{token}`, `/users/{username}`, `/recipes/{id}`, `/brews/{id}`, `/sessions/{id}` y `/compare/{id}`;
- comprobar que contenido privado devuelve un estado de permisos y no datos parciales;
- comprobar invitación válida, inválida, expirada, revocada y agotada;
- confirmar `https://brewitagain.web.app` como origen de todos los enlaces;
- confirmar que `cafelog-cl.web.app` y `cafelog-d5068.web.app` redirigen con `301` al origen canónico;
- revisar en Firebase Console que reglas e índices estén activos y sin builds pendientes.

## Límites operativos conocidos

- No hay push notifications: las notificaciones se consultan dentro de la app.
- No hay expiración programada; el estado efectivo se deriva al leer y las reglas rechazan consumos fuera de plazo.
- Feed, listas y búsqueda usan límites finitos y no tienen todavía paginación por cursor ni fan-out; deben evolucionar antes de una comunidad grande.
- El rate limit por UID no sustituye protección por IP, App Check ni detección de cuentas coordinadas.
- La moderación es una cola administrativa manual; no hay clasificación automática de contenido.
- `profileVisibility` requiere una política de lectura específica antes de prometer perfiles privados completos; `userPrivate` sí permanece privado.
- Las sesiones compartidas mantienen resultados individuales y comparación descriptiva; inferencias estadísticas o equivalencias entre ajustes de molinos distintos quedan explícitamente fuera de alcance.
- Cualquier migración de datos real, cambio de plan Firebase o incorporación de Functions requiere autorización y un plan de rollback separado.
