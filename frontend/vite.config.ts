import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)

export default defineConfig({
  plugins: [react()],
  server: {
    port: webPort,
    strictPort: true,
    proxy: {
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
})
