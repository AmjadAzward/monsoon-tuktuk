import { defineConfig } from 'vite'

export default defineConfig({
  // Keep import.meta.url relative to the loader and its bundled Basis decoder.
  optimizeDeps: { exclude: ['three/addons/loaders/KTX2Loader.js'] },
})
