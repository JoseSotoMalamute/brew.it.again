import path from 'node:path'
import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  build: {
    minify: 'esbuild',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@firebase/firestore') || id.includes('/node_modules/firebase/firestore')) return 'firebase-firestore'
          if (id.includes('@firebase/auth') || id.includes('/node_modules/firebase/auth')) return 'firebase-auth'
          if (id.includes('@firebase/') || id.includes('/node_modules/firebase/')) return 'firebase-core'
          if (id.includes('node_modules/react') || id.includes('react-router-dom')) return 'react'
          if (id.includes('@tanstack/react-query')) return 'query'
          if (id.endsWith('/src/lib/i18n.tsx')) return 'i18n'
        },
      },
    },
  },
  test: { environment: 'jsdom', setupFiles: './tests/setup.ts', exclude: [...configDefaults.exclude, 'tests/e2e/**', 'tests/firestore.rules.test.ts', 'tests/firestore.social.rules.test.ts', 'tests/storage.rules.test.ts', 'functions/**'] },
})
