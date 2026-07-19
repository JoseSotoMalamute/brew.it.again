# Seguridad de recetas

- `authorId`, `userId` y `createdByUserId` deben coincidir con `auth.uid`.
- Una versión publicada no admite update/delete; una nueva versión exige autoría de la receta y actualización atómica de `currentVersionId`.
- Una variante pública referencia una receta padre existente sin modificarla ni atribuirse su autoría.
- Equipo, setups y BrewPlans son del propietario.
- Una evaluación usa ID `<uid>_<brewAttemptId>` y verifica usuario, receta y versión del intento.
- Pasos, equipos, overrides, textos, scores, estados y visibilidad tienen límites/enums.
- Las reglas administrativas y colecciones heredadas permanecen.

Las pruebas se ejecutan con `npm run test:rules` sobre Emulator Suite.
