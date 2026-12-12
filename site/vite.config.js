import { existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { prerenderPaths } from './src/router/paths.js'

const API_TARGET = 'http://127.0.0.1:3032'
const DIST = fileURLToPath(new URL('./dist', import.meta.url))

// `vite preview` only: serve /pricing from dist/pricing/index.html, like the
// production Apache rewrite (deploy/apache/keyonduty.body.conf). Without it
// preview falls back to the home page and hydration reports false mismatches.
function previewCleanUrls() {
  return {
    name: 'kod-preview-clean-urls',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query] = String(req.url || '/').split('?')
        if (path !== '/' && !path.startsWith('/api/') && !/\.[a-z0-9]+$/i.test(path)) {
          const clean = path.replace(/\/+$/, '')
          if (existsSync(`${DIST}${clean}/index.html`)) {
            req.url = `${clean}/index.html${query ? `?${query}` : ''}`
          }
        }
        next()
      })
    },
  }
}

export default defineConfig({
  define: {
    // Copyright year fixed at build time, so prerendered HTML and the client agree.
    __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()),
    // VITE_HYDRATION_DEBUG=1 prints hydration-mismatch details in a production build.
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(
      process.env.VITE_HYDRATION_DEBUG === '1',
    ),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
    },
  },
  plugins: [vue(), previewCleanUrls()],
  server: {
    // Dev only: the website API runs on 127.0.0.1:3032 (Apache proxies /api/ in production).
    proxy: { '/api': { target: API_TARGET, changeOrigin: false } },
    fs: { allow: ['..'] },
  },
  preview: {
    proxy: { '/api': { target: API_TARGET, changeOrigin: false } },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    assetsInlineLimit: 0,
  },
  ssgOptions: {
    script: 'async',
    dirStyle: 'nested',
    formatting: 'minify',
    concurrency: 8,
    // Critical CSS inlined by beasties (installed as a dev dependency).
    beastiesOptions: { reduceInlineStyles: false },
    // "/404" is written as dist/404.html (Apache ErrorDocument), every other
    // route as dist/<route>/index.html.
    htmlFileName: (file) => (file.replace(/\\/g, '/') === '404/index.html' ? '404.html' : file),
    includedRoutes: () => prerenderPaths(),
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.js'],
    globals: false,
  },
})
