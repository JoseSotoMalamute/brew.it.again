import { defineConfig, devices } from '@playwright/test'
const emulator = process.env.E2E_FIREBASE_EMULATORS === 'true'
export default defineConfig({ testDir:'./tests/e2e', workers:emulator ? 1 : undefined, use:{baseURL:'http://127.0.0.1:5173',locale:'es-CL',trace:'on-first-retry'}, webServer:{command:`${emulator ? 'VITE_USE_FIREBASE_EMULATORS=true VITE_FIREBASE_PROJECT_ID=demo-cafelog ' : ''}npm run dev -- --host 127.0.0.1`,url:'http://127.0.0.1:5173',reuseExistingServer:!emulator}, projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['Pixel 7']}}] })
