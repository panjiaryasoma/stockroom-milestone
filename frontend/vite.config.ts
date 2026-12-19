import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:5080', '/swagger': 'http://localhost:5080' } },
  preview: { port: 4173, proxy: { '/api': 'http://localhost:5080', '/swagger': 'http://localhost:5080' } }
})
