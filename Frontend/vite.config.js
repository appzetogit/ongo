import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const foodSrc = path.resolve(__dirname, './src/modules/Food')
const servicesApi = path.resolve(__dirname, './src/services/api')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // More specific first so @food/api/* resolves to services (no backend)
      '@food/api/axios': path.resolve(servicesApi, 'axios.js'),
      '@food/api/config': path.resolve(servicesApi, 'config.js'),
      '@food/api': servicesApi,
      '@food': foodSrc,
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['react', 'react-dom', 'react-router-dom'],
  },
  optimizeDeps: {
    include: [
      '@emotion/react',
      '@emotion/styled',
      '@mui/material',
      '@mui/x-date-pickers',
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Tiny helpers every chunk needs. Unnamed, Rollup may put them inside a big
          // library chunk (it was the PDF one), and then every visitor downloads it.
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'vendor-react'
          if (!id.includes('node_modules')) return
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react'

          if (id.includes('react-router')) return 'vendor-router'
          if (id.includes('@mui/') || id.includes('@emotion/')) return 'vendor-mui'
          if (
            id.includes('stylis') ||
            id.includes('prop-types') ||
            id.includes('hoist-non-react-statics')
          ) {
            return 'vendor-mui'
          }
          if (id.includes('firebase')) return 'vendor-firebase'
          if (id.includes('@react-google-maps') || id.includes('@googlemaps/')) return 'vendor-maps'
          if (id.includes('leaflet') || id.includes('react-leaflet')) return 'vendor-leaflet'
          // Each library goes with the ones only it needs, so that vendor-core, which every
          // page downloads, holds nothing that belongs to the admin and partner panels.
          const pkg = id.replace(/\\/g, '/').split('/node_modules/').pop()
          const from = (...names) => names.some((name) => pkg.startsWith(`${name}/`))
          if (from('recharts', 'victory-vendor', 'es-toolkit', 'decimal.js-light') || pkg.startsWith('d3-')) return 'vendor-charts'
          if (from('framer-motion', 'motion-dom', 'motion-utils')) return 'vendor-motion'
          if (from('gsap', 'canvas-confetti')) return 'vendor-effects'
          if (from('lenis')) return 'vendor-lenis'
          if (
            from('jspdf', 'jspdf-autotable', 'canvg', 'core-js', 'pako', 'fast-png', 'iobuffer', 'fflate', 'dompurify',
              'rgbcolor', 'stackblur-canvas', 'svg-pathdata', 'raf')
          ) {
            return 'vendor-export-pdf'
          }
          if (from('date-fns', '@date-fns', 'date-fns-jalali', 'react-day-picker', 'dayjs')) return 'vendor-dates'
          // Used by the plain button and label, so nearly every page needs these small ones.
          if (from('@radix-ui/react-slot', '@radix-ui/react-compose-refs', '@radix-ui/react-label', '@radix-ui/react-primitive')) return 'vendor-core'
          if (from('@radix-ui', '@floating-ui', 'react-remove-scroll', 'react-remove-scroll-bar', 'react-style-singleton', 'aria-hidden')) return 'vendor-radix'
          if (from('@popperjs')) return 'vendor-mui'
          if (from('socket.io-client', 'socket.io-parser', 'engine.io-client', 'engine.io-parser')) return 'vendor-socket'
          if (id.includes('exceljs')) return 'vendor-export-excel'
          if (id.includes('html2canvas')) return 'vendor-export-canvas'
          return 'vendor-core'
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      // Backend API (default 5000)
      '/api/v1': {
        target: process.env.VITE_BACKEND_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
      // Uploaded images — same origin as frontend in dev (avoids CORP / NotSameOrigin)
      '/uploads': {
        target: process.env.VITE_BACKEND_PROXY_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
