# BrewPrint Fase 1

## Alcance implementado

La Fase 1 incorpora preflight responsive, Live a pantalla completa, timer monotónico, dos modos manuales, inicio y fin de vertidos/drawdown, pausa, cues opcionales, Wake Lock progresivo, persistencia local, sincronización discreta con Firestore, recuperación, gráfico, métricas, comparación anterior y enlace al CafeLog sensorial.

```mermaid
stateDiagram-v2
  [*] --> created
  created --> countdown
  created --> running
  countdown --> running
  running --> paused
  paused --> running
  running --> completed
  paused --> completed
  running --> aborted
  paused --> aborted
  completed --> [*]
  aborted --> [*]
```

## Reloj y resiliencia

`performance.now()` calcula intervalos durante la pestaña activa. `accumulatedElapsedMs` conserva el tramo anterior al pausar o recargar. Cada evento se escribe primero sincrónicamente en un write-ahead local, se replica en IndexedDB y solo después se intenta sincronizar. No existe una escritura por segundo.

## Compatibilidad heredada

```mermaid
flowchart LR
  RV["RecipeVersion estructurada"] --> A["recipeVersionToBrewProtocol"]
  CL["CafeLog heredado"] --> B["legacyCafeLogToBrewProtocol"]
  A --> P["BrewProtocol snapshot"]
  B --> P
```

El adaptador heredado conserva únicamente momentos y masas explícitos. Texto sin información temporal sigue siendo una etapa guiada, sin inventar tiempos o masas intermedias.

## Limitaciones reales

- Las cues dependen de soporte y de una interacción previa del usuario.
- Wake Lock, voz y vibración son mejora progresiva.
- Cerrar el navegador mientras el timer corre recupera el último elapsed persistido; no se cuenta tiempo con la app cerrada.
- La sincronización remota depende de recuperar conectividad, pero la sesión local sigue utilizable.
