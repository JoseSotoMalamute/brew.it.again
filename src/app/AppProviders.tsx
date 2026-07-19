import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './AuthProvider'
import { LanguageProvider } from '@/lib/i18n'

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60_000, gcTime: 15 * 60_000, retry: 1, refetchOnWindowFocus: false } } }))
  return <QueryClientProvider client={client}><BrowserRouter><LanguageProvider><AuthProvider>{children}</AuthProvider></LanguageProvider></BrowserRouter></QueryClientProvider>
}
