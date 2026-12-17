import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: {
    alias: { '@practice': fileURLToPath(new URL('../../practice-ui', import.meta.url)) },
    dedupe: ['react', 'lucide-react']
  },
  server: {
    fs: { allow: ['.', '../../practice-ui'] },
    proxy: { '/api': 'http://127.0.0.1:3201' }
  }
})
