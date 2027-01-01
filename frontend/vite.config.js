import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function cleanBackendAssetsPlugin() {
  return {
    name: 'clean-backend-assets',
    buildStart() {
      const assetsDir = path.resolve(rootDir, '../backend/public/assets')
      if (fs.existsSync(assetsDir)) {
        fs.rmSync(assetsDir, { recursive: true, force: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), cleanBackendAssetsPlugin()],
  build: {
    outDir: path.resolve(rootDir, '../backend/public'),
    emptyOutDir: false,
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
