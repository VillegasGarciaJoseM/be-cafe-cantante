import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En desarrollo el navegador (también el del móvil) llama a /api en el mismo origen y Vite lo reenvía al backend.
// Así no hay que exponer ni configurar la URL del backend en el cliente.
const target = process.env.API_PROXY_TARGET ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    allowedHosts: true, // acceso desde el móvil por IP o nombre .local de la red
    watch: process.env.VITE_USE_POLLING ? { usePolling: true, interval: 300 } : undefined,
    proxy: { '/api': { target, changeOrigin: true } },
  },
  preview: { proxy: { '/api': { target, changeOrigin: true } } },
})
