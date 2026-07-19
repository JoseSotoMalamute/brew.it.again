import { Component, type ErrorInfo, type ReactNode } from 'react'

const recoveryKey = 'cafelog-chunk-recovery'

function isChunkLoadError(error: Error) {
  return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed/i.test(error.message)
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('app_render_error', { message: error.message, componentStack: info.componentStack })
    if (!isChunkLoadError(error) || sessionStorage.getItem(recoveryKey)) return
    sessionStorage.setItem(recoveryKey, '1')
    void caches.keys()
      .then((names) => Promise.all(names.map((name) => caches.delete(name))))
      .finally(() => window.location.reload())
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="grid min-h-dvh place-items-center bg-warm p-6 text-center text-espresso">
        <div className="max-w-md">
          <h1 className="font-display text-3xl">No pudimos abrir esta pantalla</h1>
          <p className="mt-3 text-sm leading-6 text-soft">Actualiza la aplicación para cargar la versión más reciente.</p>
          <button className="mt-5 min-h-11 rounded-xl bg-leaf px-5 font-bold text-white" onClick={() => {
            sessionStorage.removeItem(recoveryKey)
            window.location.reload()
          }}>Actualizar</button>
        </div>
      </main>
    )
  }
}
