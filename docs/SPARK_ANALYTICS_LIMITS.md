# Límites analíticos en Spark

El límite inicial es 100 registros por análisis y está configurado en código. Toda respuesta indica si fue truncada. No hay listeners analíticos, jobs, agregados críticos mantenidos solo por cliente ni cálculos en cada render. TanStack Query conserva resultados de lecturas acotadas.

Los resultados globales de alta concurrencia no son autoritativos en el MVP. Se recalculan desde datos fuente. Si la muestra supera el límite, se debe paginar o migrar el cálculo, nunca fingir exhaustividad.
