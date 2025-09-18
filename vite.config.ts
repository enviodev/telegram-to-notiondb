import { defineConfig } from 'vite'
import path from 'node:path'
import electron from 'vite-plugin-electron/simple'
import renderer from 'vite-plugin-electron-renderer'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    electron({
      main: {
        entry: 'electron/main.ts',
        onstart(options) { options.startup() },
        vite: { build: { rollupOptions: { external: ['keytar'] } } },
      },
      preload: {
        input: path.join(__dirname, 'electron/preload.ts'),
        vite: { build: { rollupOptions: { external: ['electron'] } } },
      },
      renderer: {},
    }),
    renderer(),
  ],
})
