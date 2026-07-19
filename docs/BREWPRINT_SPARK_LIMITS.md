# BrewPrint y Firebase Spark

BrewPrint Fase 1 usa Firebase Authentication, Cloud Firestore, Emulator Suite y Hosting clásico. No requiere Functions, Storage, App Hosting, Cloud Run ni servicios pagados.

## Control de costos y volumen

- Eventos discretos; cero muestreo continuo.
- Menos de 30 eventos esperados y máximo 64.
- Escrituras al crear, pausar, checkpoints, completar o abortar; nunca por segundo.
- Resumen derivado pequeño para listas; los cálculos son reproducibles desde snapshot y eventos.
- Índices limitados a usuario, receta/versión, bolsa, estado y fecha de término.

## Offline

El timer y los botones son locales. Un write-ahead en `localStorage` protege el último gesto frente a recarga inmediata; IndexedDB conserva el registro estructurado. Firestore se sincroniza por checkpoints y al recuperar conectividad. La UI informa cuando la escritura remota no pudo confirmarse.

## Límites

No hay procesamiento multimedia, muestras por segundo ni documentos de tamaño creciente sin cota. La Fase 2 deberá conservar estos límites y no subir audio.
