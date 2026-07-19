# Descubrimiento de recetas

La consulta progresa por costo y relevancia: lote exacto, café exacto y luego relacionadas. Cada tarjeta etiqueta el nivel: lote exacto, mismo café y tostador, edición relacionada, perfil similar o solo método.

La exploración usa límites de 20–40 documentos, caché de TanStack Query y `staleTime`. Los filtros locales se aplican sobre ese conjunto acotado. No hay listeners globales ni consulta masiva de versiones/evaluaciones.

Ordenamientos: coincidencia, reproducibilidad, evaluación ajustada, recencia, cantidad de preparaciones, compatibilidad, tendencia y experimentales. Cada ranking enlaza su metodología.
