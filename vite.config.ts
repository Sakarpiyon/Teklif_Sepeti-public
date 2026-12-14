import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './src/manifest'

export default defineConfig({
  plugins: [react(), crx({ manifest })],
  build: {
    rollupOptions: {
      input: {
        popup: 'src/pages/popup/index.html',
        options: 'src/pages/options/index.html',
        pdf: 'src/pages/pdf/index.html',
      },
    },
  },
  resolve: {
    alias: {
      'optimal-select': 'optimal-select/lib/index.js',
    },
  },
})
