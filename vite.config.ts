import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const mediapipe = JSON.parse(readFileSync('./node_modules/@mediapipe/tasks-vision/package.json', 'utf8')) as { version: string }

export default defineConfig(({ mode }) => ({
  base: './',
  define: { __MP_VERSION__: JSON.stringify(mediapipe.version) },
  // `--mode single` produces one double-clickable HTML file for quick preview.
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: mode === 'single' ? { outDir: 'preview', copyPublicDir: false } : { outDir: 'dist' },
}))
