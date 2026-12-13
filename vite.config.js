import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true },
  // three.js is one large library; it loads after the text, in its own file.
  build: { chunkSizeWarningLimit: 1200 },
})
