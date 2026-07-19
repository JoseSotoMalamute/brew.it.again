# Modelo de experiencia

CafeLog organiza la experiencia como **Registra → Revela → Ajusta → Comparte**.

- **Registra:** el modo rápido captura café, método, gusto, recompra y percepción. El completo revela receta y cata avanzada de forma progresiva.
- **Revela:** después de guardar se comparan la percepción propia, las notas declaradas y una comunidad agregada primero por persona.
- **Ajusta:** una bolsa activa agrupa intentos, descuenta la dosis en una transacción cliente y propone cambiar una variable por vez.
- **Comparte:** una receta preferida puede guardarse, replicarse o adaptarse conservando `parentCafeLogId` y `rootCafeLogId`.

La página inicial no comienza con el feed. Prioriza bolsa, próxima preparación, resumen, descubrimiento reciente, comunidad, misión y exploración.

## Modelo de datos

- `activeBags`: privada, acotada y propiedad de una persona.
- `cafeLogs`: documento reproducible o rápido, con cata ciega y linaje opcional.
- `preferredRecipeHistory`: historial inmutable de cambios de receta preferida.
- `reactions`: ID determinístico por persona, publicación y tipo.

No hay listeners globales, tareas programadas, fotografías ni procesamiento de servidor.

El modo **Preparar con esta receta** usa un cronómetro local y etapas de vertido con APIs web estándar. **Comparar dos preparaciones** crea un documento `experiments`, enlaza las tazas A/B de forma transaccional y deja la conclusión en manos de la persona.
