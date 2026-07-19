# Backend analítico futuro

No se implementan hoy BigQuery, PostgreSQL, modelos bayesianos, ML, funciones ni procesamiento programado. La separación entre datos crudos y `src/analytics` permite portar funciones a un backend posterior, agregar intervalos, modelos jerárquicos, exportación anonimizada y estudios comunitarios sin cambiar IDs, unidades o procedencia.
