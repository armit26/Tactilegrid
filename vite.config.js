import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import parseFloorplanHandler from './api/parse-floorplan.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-parse-floorplan',
        configureServer(server) {
          server.middlewares.use('/api/parse-floorplan', (req, res, next) => {
            if (req.method !== 'POST') return next()
            let raw = ''
            req.on('data', (chunk) => {
              raw += chunk
            })
            req.on('end', async () => {
              try {
                req.body = raw ? JSON.parse(raw) : {}
              } catch {
                req.body = {}
              }
              res.status = (code) => {
                res.statusCode = code
                return res
              }
              res.json = (data) => {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify(data))
              }
              await parseFloorplanHandler(req, res)
            })
          })
        },
      },
    ],
  }
})
