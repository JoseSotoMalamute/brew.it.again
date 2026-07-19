import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from '@/app/AppProviders'
import { AppRouter } from '@/app/AppRouter'
import { AppErrorBoundary } from '@/app/AppErrorBoundary'
import { initializePwaInstall } from '@/lib/pwa-install'
import '@/index.css'

initializePwaInstall()
createRoot(document.getElementById('root')!).render(<StrictMode><AppErrorBoundary><AppProviders><AppRouter/></AppProviders></AppErrorBoundary></StrictMode>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js') })
}
