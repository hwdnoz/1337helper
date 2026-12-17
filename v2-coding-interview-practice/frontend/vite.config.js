import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression'
import { imagetools } from 'vite-imagetools'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  resolve: {
    alias: { '@practice': fileURLToPath(new URL('../../practice-ui', import.meta.url)) },
    dedupe: ['react', 'lucide-react']
  },
  plugins: [
    react(),
    // Compress assets with gzip
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
      threshold: 10240, // Only compress files > 10kb
      deleteOriginFile: false
    }),
    // Compress assets with brotli (better compression than gzip)
    viteCompression({
      algorithm: 'brotliCompress',
      ext: '.br',
      threshold: 10240,
      deleteOriginFile: false
    }),
    // Image optimization (for future use)
    imagetools(),
    // Bundle analyzer - generates stats.html
    visualizer({
      open: false, // Set to true to auto-open in browser
      filename: 'dist/stats.html',
      gzipSize: true,
      brotliSize: true,
      template: 'treemap' // Options: treemap, sunburst, network
    })
  ],
  server: {
    fs: { allow: ['.', '../../practice-ui'] },
    port: 3101,
    strictPort: true,
    host: '0.0.0.0', // allow access from outside container
    watch: {
      usePolling: true // enable polling for docker volumes
    }
  },
  build: {
    // Enable minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info'] // Remove specific console methods
      }
    },
    // CSS minification (enabled by default but being explicit)
    cssMinify: true,
    // Chunk size warnings
    chunkSizeWarningLimit: 500,
    // Code splitting for better caching
    rollupOptions: {
      output: {
        // Ensure consistent hashing for better caching
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',

        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'codemirror': ['@uiw/react-codemirror', '@codemirror/lang-python', '@replit/codemirror-vim']
        }
      }
    },
    // Source maps for debugging (disable in production for smaller size)
    sourcemap: false,
    // Asset inline threshold (assets < 4kb become base64)
    assetsInlineLimit: 4096,
    // Improve module preloading
    modulePreload: {
      polyfill: true
    },
    // Target modern browsers for better optimization
    target: 'es2020'
  }
})
