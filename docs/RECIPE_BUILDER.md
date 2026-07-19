# Constructor de recetas

El constructor es mobile-first y tiene cinco etapas: identidad, parámetros base, pasos, equipo y vista previa. El borrador se guarda localmente por usuario y receta.

- Ratio, delta de masa, acumulado, duración y caudal se calculan en `normalizeRecipeSteps`.
- Máximo: 32 pasos.
- Los pasos se pueden añadir, duplicar, mover y eliminar.
- Las 12 plantillas crean un punto de partida editable; no afirman ser universales.
- Publicar cambios sobre una receta propia crea una `RecipeVersion`; adaptar otra crea una nueva `Recipe` con linaje.

La vista previa usa el mismo modelo que `recipeVersionToBrewProtocol`, evitando una segunda interpretación del protocolo.
