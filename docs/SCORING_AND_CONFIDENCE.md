# Puntuación, afinidad y confianza

## Huella comunitaria

1. Se agrupan CafeLogs por `userId`.
2. Se calcula el promedio personal para el café.
3. Se agregan esos promedios personales con el mismo peso.

La dispersión sensorial es la desviación absoluta media: hasta `0,55` indica consenso alto, hasta `1,05` medio y sobre ese valor bajo. Menos de 3 personas es “muestra inicial”; 3–4 es confianza baja; 5–11 media; 12 o más alta.

Un café se etiqueta como polarizante solo con al menos 5 personas, 35 % con puntuación `>= 4,5` y 20 % bajo `3`.

## Afinidad

La afinidad combina 60 % de distancia sensorial normalizada, 25 % de Jaccard entre familias y 15 % de Jaccard entre métodos. El resultado se multiplica por `min(muestraA, muestraB) / 5`, limitado a 1, para penalizar muestras pequeñas.

## Replicabilidad

Se cuentan documentos cuyo `parentCafeLogId` o `rootCafeLogId` apunta a la receta. Se separan replicaciones exactas y variantes. La tasa principal es el porcentaje de replicaciones con puntuación igual o superior a 4; nunca reemplaza el tamaño de muestra.

Las recomendaciones de ajuste son reglas determinísticas y usan lenguaje condicional. Nunca atribuyen causalidad.
