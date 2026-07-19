# Límites operativos en Firebase Spark

- Hosting clásico, Authentication, Firestore, Rules y Emulator Suite; sin Functions, Storage, App Hosting o servicios pagados.
- Páginas de 20–40 recetas; historial máximo 32 versiones visibles por carga.
- Máximo 32 pasos, 16 requerimientos/mapeos y 12 equipos adicionales por setup.
- Lectura progresiva: lote → café → relacionadas. Evaluaciones y réplicas solo al abrir ficha/analítica.
- Métricas se calculan en cliente sobre muestras limitadas; no son una única fuente de verdad y pueden recalcularse.
- Índices explícitos cubren exploración y repositorio personal.

Si el volumen supera consultas limitadas o cálculos interactivos razonables, la evolución futura deberá diseñarse aparte; esta implementación no activa Blaze ni procesamiento en segundo plano.
