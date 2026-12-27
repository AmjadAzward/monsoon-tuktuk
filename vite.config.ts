import { defineConfig } from 'vite'
import { leaderboard } from './server/scores.mjs'

// Development and preview never submit to the production leaderboard.
function localScores(server) {
  let rows = []
  server.middlewares.use(
    '/api/leaderboard',
    leaderboard({
      read: async () => ({ rows, etag: rows }),
      write: async (next, etag) => {
        if (rows !== etag) return false
        rows = next
        return true
      },
    }),
  )
}

export default defineConfig({
  plugins: [{ name: 'local-scores', configureServer: localScores, configurePreviewServer: localScores }],
  // Keep import.meta.url relative to the loader and its bundled Basis decoder.
  optimizeDeps: { include: ['three'], exclude: ['three/addons/loaders/KTX2Loader.js'] },
})
