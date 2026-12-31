/* global process */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import assistant from './api/assistant.js'

// Serves /api/assistant during `npm run dev`, with the key from .env.local.
const devAssistant = (mode) => ({
  name: 'dev-assistant',
  configureServer(server) {
    const env = loadEnv(mode, process.cwd(), 'GEMINI_')
    for (const [name, value] of Object.entries(env)) process.env[name] ??= value
    server.middlewares.use('/api/assistant', assistant)
  },
})

export default defineConfig(({ mode }) => ({
  plugins: [react(), devAssistant(mode)],
  // Vercel serves from the root; GitHub Pages serves from the repo folder.
  base: process.env.VERCEL || process.env.SERVE_ROOT ? '/' : '/GlobalPort-project/',
}))
