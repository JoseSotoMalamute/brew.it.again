# Historical Spark-only baseline

> Historical report: this predates the Build Week Firebase Functions and temporary Storage integration. See the root README for current setup and billing requirements.

## Servicios usados

- Firebase Hosting clásico sirve una SPA estática desde `dist/`.
- Firebase Authentication usa el proveedor Google.
- Cloud Firestore persiste perfiles, cafés, CafeLogs e interacciones. Las fotos de café se guardan como miniaturas optimizadas de hasta 100 KB dentro de su ficha.
- Security Rules valida autorización, propietarios, tipos, longitudes y rangos.
- Emulator Suite cubre Authentication, Firestore y Hosting en desarrollo.

No se usa App Check en el primer despliegue. Puede activarse con reCAPTCHA Enterprise en modo compatible con las cuotas gratuitas después de observar tráfico real, sin afirmar que sustituye la autorización de las reglas.

## Servicios excluidos

No se usan App Hosting, Cloud Functions, Cloud Run, Cloud Storage, Extensions, Data/SQL Connect, Cloud SQL, PostgreSQL, Secret Manager, tareas programadas ni servicios externos pagos. Si se aprovisionó SQL Connect accidentalmente desde Firebase Console, debe eliminarse: CafeLog no contiene configuración ni código que lo consuma.

## Ahorro de lecturas

- Consultas limitadas: 20 publicaciones por feed, 40 cafés por catálogo y 100 CafeLogs por perfil comunitario.
- No hay listeners permanentes en feeds. El único listener es el documento del perfil de la sesión actual.
- TanStack Query mantiene caché con `staleTime` de 60 segundos y `gcTime` de 10 minutos.
- Los CafeLogs denormalizan nombre, username, avatar, café y tostador.
- Likes, follows y guardados usan documentos independientes e IDs determinísticos.
- Los textos de comentarios se cargan solo cuando se abre la conversación. Las tarjetas consultan únicamente agregados de likes y comentarios, con caché de TanStack Query.
- Los perfiles comunitarios agrupan en cliente y deben paginarse o preagregarse al superar 100 registros.

## Límites a vigilar

Revisar cada semana en Usage and billing: lecturas/escrituras diarias de Firestore, almacenamiento, transferencia de Hosting y usuarios activos de Authentication. También revisar índices fallidos y consultas que repiten lecturas.

Señales para evaluar Blaze: agotamiento recurrente de cuotas, necesidad de rate limiting resistente a atacantes, agregaciones confiables, notificaciones, conservar fotos originales o moderación automatizada. La migración no debe ocurrir solo para ocultar una consulta ineficiente.

## Plan de migración

Mantener los tipos y servicios actuales. Migrar las miniaturas embebidas a un proveedor de archivos si se necesitan originales o varias fotos; añadir un backend autenticado para contadores, moderación y rate limiting; migrar las agregaciones del cliente a trabajos controlados. Las reglas de Firestore siguen siendo la última barrera de autorización.
