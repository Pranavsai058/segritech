import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// ONE config for local dev AND deployment.
// `server.proxy` is only used by `npm run dev`; `npm run build` ignores it, so the
// same file produces the production bundle (nginx does the /api proxying there).
const BACKEND = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    proxy: {
      // /api/xyz -> Django /xyz   (same rewrite nginx does in production)
      '/api': {
        target: BACKEND,
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/media': { target: BACKEND, changeOrigin: true, secure: false },
      '/static': { target: BACKEND, changeOrigin: true, secure: false },
      '/admin': { target: BACKEND, changeOrigin: true, secure: false },
    },
  },
})
