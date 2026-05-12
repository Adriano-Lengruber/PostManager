import { createClient } from '@supabase/supabase-js'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import { traeBadgePlugin } from 'vite-plugin-trae-solo-badge';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const supabaseUrl = env.VITE_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

  return {
    build: {
      sourcemap: 'hidden',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return

            if (id.includes('recharts') || id.includes('d3-')) {
              return 'charts'
            }

            if (id.includes('@supabase') || id.includes('@tanstack')) {
              return 'data'
            }

            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'react-core'
            }

            if (id.includes('framer-motion')) {
              return 'motion'
            }

            if (id.includes('@radix-ui')) {
              return 'ui-kit'
            }

            if (id.includes('date-fns')) {
              return 'date'
            }

            if (id.includes('lucide-react')) {
              return 'icons'
            }
          },
        },
      },
    },
    plugins: [
      react({
        babel: {
          plugins: [
            'react-dev-locator',
          ],
        },
      }),
      {
        name: 'local-supabase-admin-signup',
        configureServer(server) {
          server.middlewares.use('/api/dev-auth/register', async (req, res, next) => {
            if (req.method !== 'POST') {
              return next()
            }

            if (!supabaseUrl || !serviceRoleKey) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                error: 'Cadastro admin local indisponivel. Configure VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.',
              }))
              return
            }

            try {
              const body = await new Promise<string>((resolve, reject) => {
                let data = ''

                req.on('data', (chunk) => {
                  data += chunk
                })

                req.on('end', () => resolve(data))
                req.on('error', reject)
              })

              const payload = JSON.parse(body || '{}') as {
                email?: string
                password?: string
                name?: string
              }

              if (!payload.email || !payload.password || !payload.name) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Nome, email e senha sao obrigatorios.' }))
                return
              }

              const adminClient = createClient(supabaseUrl, serviceRoleKey, {
                auth: {
                  autoRefreshToken: false,
                  persistSession: false,
                },
              })

              const { data, error } = await adminClient.auth.admin.createUser({
                email: payload.email,
                password: payload.password,
                email_confirm: true,
                user_metadata: { name: payload.name },
              })

              if (error) {
                res.statusCode = /already registered/i.test(error.message) ? 409 : 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: error.message }))
                return
              }

              res.statusCode = 201
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({
                user: {
                  id: data.user?.id,
                  email: data.user?.email,
                },
              }))
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Falha ao criar usuario no endpoint local.'
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: message }))
            }
          })
        },
      },
      traeBadgePlugin({
        variant: 'dark',
        position: 'bottom-right',
        prodOnly: true,
        clickable: true,
        clickUrl: 'https://www.trae.ai/solo?showJoin=1',
        autoTheme: true,
        autoThemeTarget: '#root'
      }), 
      tsconfigPaths()
    ],
  }
})
