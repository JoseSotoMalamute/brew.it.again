# Guía de Estilo Editorial: Brew++

Brew++ (`brewpp`) es un pseudolenguaje inspirado en C++, terminales, control de versiones (Git) y programación en general. Está diseñado para actuar como un "easter egg" divertido y estético dentro de `brew.it.again()`.

El principio rector es:
```cpp
if (language == BrewPlusPlus) {
    lookLikeCpp();
    remainReadable();
    keepBrewing();
}
```

---

## 1. Filosofía de Legibilidad

Brew++ debe parecer código a primera vista, pero debe poder entenderse después de leerlo una sola vez. No se requiere que el usuario final tenga conocimientos técnicos de programación.

* **Evitar**: Sintaxis compleja de C++ como punteros (`*`, `&`), gestión de memoria (`malloc`, `free`), casting, metaprogramación o namespaces profundos.
* **Priorizar**: Llamadas a funciones con nombres descriptivos en inglés, propiedades asignadas y comentarios de código en lenguaje natural.

---

## 2. Reglas Gramaticales y de Formato

### 2.1 Acciones (Funciones)
Las acciones interactivas y botones se representan mediante llamadas a funciones con la convención **camelCase** y paréntesis de cierre `();`.
* **Correcto**: `saveRecipe();`, `createMyVersion();`, `startBrewing();`, `share();`
* **Incorrecto**: `save_recipe()`, `SaveRecipe()`, `saveRecipe` (sin paréntesis ni punto y coma).

### 2.2 Navegación
Las páginas o secciones principales se representan como funciones limpias sin punto y coma, o propiedades de objetos:
* **Ejemplos**: `home()`, `recipes()`, `myCoffee()`, `community()`, `profile()`, `settings()`
* **Referencias a objetos**: `brew.recipes`, `brew.community`, `user.profile`

### 2.3 Estados
Los estados y valores informativos se muestran como asignaciones de variables con punto y coma:
* **Ejemplos**: `status = ready;`, `status = brewing;`, `recipe.saved = true;`, `request.pending = true;`

### 2.4 Textos Explicativos Largos
Los párrafos descriptivos largos no deben forzarse a parecer código complejo. Se conservan en lenguaje natural y se preceden de comentarios de código (`//`):
* **Ejemplo**:
  ```cpp
  // Esta receta fue adaptada desde un V60 estándar.
  // Puedes modificar los vertidos antes de guardar tu versión.
  ```

### 2.5 Preguntas
Las preguntas breves añaden un signo de interrogación al final de la propiedad o utilizan funciones de confirmación:
* **Ejemplos**: `deleteRecipe?`, `discardChanges?`, `confirmDelete();`

### 2.6 Errores
Se muestra un identificador técnico de error en minúsculas y snake_case, seguido de una explicación en lenguaje natural como comentario:
* **Ejemplo**:
  ```cpp
  error: connection_timeout;
  // Revisa tu conexión e intenta de nuevo.
  ```

### 2.7 Estados Vacíos
Se representan mediante condiciones condicionales `if (vector.empty())`:
* **Ejemplo**:
  ```cpp
  if (recipes.empty()) {
      createFirstRecipe();
  }
  ```

---

## 3. Glosario de Términos Canónicos

Para mantener la consistencia en todas las vistas de la app, se definen los siguientes términos:

| Español | Inglés | Brew++ |
| :--- | :--- | :--- |
| **Inicio** | Home | `home()` |
| **Mis recetas** | My recipes | `recipes()` |
| **Mis cafés** | My coffees | `myCoffee()` |
| **Comunidad** | Community | `community()` |
| **Mi Perfil** | My Profile | `profile()` |
| **Ajustes** | Settings | `settings()` |
| **Guardar** | Save | `save()` |
| **Editar** | Edit | `edit()` |
| **Eliminar** | Delete | `remove()` |
| **Cancelar** | Cancel | `cancel()` |
| **Cargando...** | Loading... | `brewingData.load();` |
| **Registrar taza** | Log cup | `logCup();` |
| **Preparar ahora** | Brew now | `brewNow();` |
| **Crear mi versión** | Create my version | `createMyVersion();` |
| **Adaptar a mi equipo** | Adapt to my gear | `adaptToMyEquipment();` |
| **Historial de versiones** | Version history | `versionHistory()` |
| **Versión actual** | Current version | `currentVersion` |

---

## 4. Tipografía y Estética Visual

* **Tipografía**: Cuando Brew++ está activo, se añade la clase `.font-mono-active` a la raíz de la aplicación para renderizar menús, botones, títulos, timers, ratios y versiones con la pila monoespaciada nativa del sistema. Los bloques extensos de texto explicativo pueden mantener la fuente sans-serif para preservar legibilidad.
* **Diseño**: Se mantiene la paleta de colores minimalista de la marca (fondos claros, grises, verde apagado y tonos espresso/café). Se evita el aspecto de terminal negra con letras verde neón.

---

## 5. Reglas de Accesibilidad (A11y)

Brew++ es estético y no debe ser una barrera para los usuarios.
1. Todos los elementos interactivos que muestren código en Brew++ deben conservar un atributo `aria-label` descriptivo en lenguaje natural (ej. `aria-label="Guardar receta"` para un botón que muestra `saveRecipe();`).
2. Mantener contraste WCAG 2.2 AA.
3. El cambio de idioma debe ser anunciado a lectores de pantalla.
