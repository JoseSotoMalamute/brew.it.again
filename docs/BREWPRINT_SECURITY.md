# Seguridad BrewPrint

## Reglas

- Solo una cuenta autenticada crea sesiones con su propio `userId`.
- Una bolsa vinculada debe pertenecer a esa cuenta.
- Propietario, café, receta, versión y creación son inmutables.
- `completed` y `aborted` son estados terminales.
- Cada evento valida enum, fuente, tiempo no negativo, masa 0–5000 g y textos acotados.
- Los slots `0..63` hacen cumplir el máximo sin confiar en un array opaco.
- Las sesiones privadas solo son visibles al propietario y administradores.
- La lectura pública requiere un CafeLog público publicado o BrewAttempt público publicado enlazado.

```mermaid
flowchart TD
  A["Escritura cliente"] --> B{"auth.uid = session.userId"}
  B -->|no| X["Rechazar"]
  B -->|sí| C{"Estado y campos válidos"}
  C -->|no| X
  C -->|sí| D{"Evento 0..63 válido"}
  D -->|no| X
  D -->|sí| E["Aceptar"]
```

Las pruebas de reglas cubren propiedad, estado terminal, tipos de evento, tiempos, masas y el slot máximo. Los eventos remotos son inmutables; una corrección manual se agrega como un evento nuevo para conservar trazabilidad.
