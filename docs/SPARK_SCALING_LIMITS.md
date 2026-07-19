# Límites de escala en Firebase Spark

## Lecturas actuales

- Inicio: hasta 40 cafés, 20 CafeLogs propios, 20 comunitarios y 30 bolsas.
- Ficha: hasta 100 CafeLogs del café.
- Viaje: hasta 50 CafeLogs de una bolsa.
- Reacciones: hasta 100 por publicación y solo al renderizarla.
- Comentarios: hasta 30 y únicamente al abrirlos.

TanStack Query deduplica lecturas y usa `staleTime` en catálogo, comunidad, bolsas y reacciones. No hay listeners permanentes ni consultas ilimitadas.

## Feed

En Spark el feed debe mezclar en cliente lotes limitados. La versión actual mantiene el orden reciente como superficie estable; una mezcla 35/25/20/10/10 exige más señales de seguimiento, afinidad, región y utilidad, y debe implementarse solo cuando exista una muestra real suficiente. No se simulan categorías vacías.

## Cuándo deja de bastar

Agregados históricos globales, círculos masivos, contadores resistentes a abuso, ranking de variantes y fan-out de feed requieren procesamiento confiable. Antes de ese punto deben mantenerse bajo demanda y con muestras acotadas.
