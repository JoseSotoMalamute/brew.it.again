# Historical future-architecture plan

> Historical report: selected backend and AI items are now implemented in source. See the root README and `docs/gpt-coffee-photo-import.md` for the current boundary.

El MVP no muestra controles ficticios para estas capacidades.

- **Fotografías originales:** migrar las miniaturas embebidas actuales a Cloud Storage u otro proveedor si se necesitan varias fotos, archivos originales o moderación automatizada.
- **Backend confiable:** añadir una API autenticada solo cuando exista presupuesto para contadores, exportaciones, integraciones con tostadores y rate limiting real.
- **Agregaciones:** mover el cálculo limitado de `aggregateCommunity` a agregados verificables y regenerables.
- **Notificaciones y tareas:** añadir colas idempotentes y preferencias de entrega; hoy no hay procesos en segundo plano.
- **Moderación automática:** conservar reportes humanos y sumar clasificadores solo con revisión y apelación.
- **Búsqueda avanzada:** sustituir keywords/prefijos por un índice de texto con sincronización confiable.
- **Recomendaciones ML:** mantener la explicación y usar el resultado determinístico como baseline medible.
- **Marketplace:** diseñarlo como producto separado con pagos, términos y soporte; no mezclarlo con CafeLogs.
- **Aplicación móvil:** reutilizar reglas, tipos de dominio y servicios; no asumir compatibilidad directa de UI.
- **PostgreSQL analítico:** exportar datos minimizados con consentimiento; no reemplazar Firestore transaccional sin un plan.
- **Exportación de datos:** generar archivos mediante backend autenticado y expiración controlada.
- **Integraciones, escaneo e IA:** agregar interfaces específicas para tostadores, lectura de etiquetas y extracción asistida, siempre con confirmación humana.
