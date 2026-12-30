import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

// The environment variables of the build: PUBLIC_URL (where the site is hosted), BUILD_PATH (output directory),
// REACT_APP_SERVER_URL and REACT_APP_PAGES (see src/config.js). Read from the environment or from .env files.
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, root, ['PUBLIC_URL', 'BUILD_PATH', 'REACT_APP_'])
  const publicUrl = env.PUBLIC_URL || ''
  const inlined = {
    PUBLIC_URL: publicUrl,
    REACT_APP_SERVER_URL: env.REACT_APP_SERVER_URL || '',
    REACT_APP_PAGES: env.REACT_APP_PAGES || '',
  }
  return {
    root,
    // a build without PUBLIC_URL refers to its assets relatively
    base: command === 'build' ? `${publicUrl.replace(/\/$/, '') || (publicUrl ? '' : '.')}/` : '/',
    plugins: [react()],
    define: Object.fromEntries(Object.entries(inlined).map(([k, v]) => [`process.env.${k}`, JSON.stringify(v)])),
    // the server's CORS setup allows this origin
    server: { port: 3000, strictPort: true },
    build: { outDir: env.BUILD_PATH || 'build', emptyOutDir: true, assetsDir: 'static', sourcemap: true },
    test: { environment: 'jsdom', globals: true, setupFiles: './src/setupTests.js' },
  }
})
