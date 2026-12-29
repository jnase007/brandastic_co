import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import { writeFeaturePriority } from './server/featurePriority.js'
import { assertTeam, loadHostingPortfolio } from './server/hostingData.js'
import { loadWebsites } from './server/websitesData.js'
import { billingResponseHeaders, runBillingRequest } from './server/billingHttp.js'
import { analyticsResponseHeaders, runAnalyticsRequest } from './server/analyticsHttp.js'
import { listCompetitors, loadCompetitorAds, removeCompetitor, saveCompetitor, SEED_COMPETITORS } from './server/competitorAds.js'
import { runRankCheckRequest } from './server/analyticsRankCheck.js'
import { emptySubscriptions, loadBillingSubscriptions } from './server/billingSubscriptions.js'
import { getTeamPerformance } from './server/teamPerformanceData.js'
import { assertProfitabilityAccess, getProfitability, getProfitabilityForSlug } from './server/profitabilityData.js'
import { assertHoursAccess } from './server/teamAccess.js'
import { ORG_STRUCTURE_HTML } from './server/orgStructureHtml.js'

// Generate a build version for cache busting
const buildVersion = Date.now().toString(36)

// https://vitejs.dev/config/
function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString()))
    req.on('error', reject)
  })
}

// Local /api/hosting-data uses the same Jira and Tempo keys as dash.
function hostingPlugin(env) {
  return {
    name: 'hosting-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname !== '/api/hosting-data') return next()
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }
        try {
          const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
          const gate = await assertTeam(env, token)
          if (!gate.ok) {
            res.statusCode = gate.status
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: gate.error }))
            return
          }
          const body = await loadHostingPortfolio(env, token)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error.message || 'Could not load hosting' }))
        }
      })
    },
  }
}

function websitesPlugin(env) {
  return {
    name: 'websites-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname !== '/api/websites-data') return next()
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }
        try {
          const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
          const gate = await assertTeam(env, token)
          if (!gate.ok) {
            res.statusCode = gate.status
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: gate.error }))
            return
          }
          const body = await loadWebsites(env)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=300')
          res.end(JSON.stringify(body))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error.message || 'Could not load websites' }))
        }
      })
    },
  }
}

function billingPlugin(env) {
  return {
    name: 'billing-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname === '/dev/billing-subscriptions-fixture') {
          res.setHeader('Cache-Control', 'no-store')
          res.setHeader('Content-Type', 'application/json')
          try {
            const raw = fs.readFileSync(path.resolve(__dirname, 'tests/fixtures/billing-subscriptions.json'), 'utf8')
            const subscriptions = loadBillingSubscriptions({ BILLING_SUBSCRIPTIONS_JSON: raw })
            res.statusCode = 200
            res.end(JSON.stringify({
              sample: false,
              updated_at: null,
              clients: [],
              alerts: [],
              non_recurring_unpaid: [],
              other_open: [],
              summary: {
                mrr: 0,
                client_count: 0,
                open_balance: 0,
                overdue_balance: 0,
                no_payment_90_count: 0,
              },
              subscriptions,
            }))
          } catch {
            res.statusCode = 200
            res.end(JSON.stringify({
              sample: false,
              updated_at: null,
              clients: [],
              alerts: [],
              non_recurring_unpaid: [],
              other_open: [],
              summary: { mrr: 0, client_count: 0, open_balance: 0, overdue_balance: 0, no_payment_90_count: 0 },
              subscriptions: emptySubscriptions(),
            }))
          }
          return
        }
        const kind = pathname === '/api/billing-data' ? 'data' : pathname === '/api/billing-access' ? 'access' : null
        if (!kind) return next()
        const headers = billingResponseHeaders()
        for (const [key, value] of Object.entries(headers)) res.setHeader(key, value)
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const result = await runBillingRequest(env, { method: req.method, token, kind })
        res.statusCode = result.status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(result.body))
      })
    },
  }
}

function analyticsPlugin(env) {
  return {
    name: 'analytics-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        const rank = pathname === '/api/analytics-rank-check'
        const data = pathname === '/api/analytics-data'
        if (!rank && !data) return next()
        const headers = analyticsResponseHeaders()
        for (const [key, value] of Object.entries(headers)) res.setHeader(key, value)
        const url = new URL(req.url, 'http://localhost')
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const result = rank
          ? await runRankCheckRequest(env, { method: req.method, token, action: url.searchParams.get('action'), runId: url.searchParams.get('runId') })
          : await runAnalyticsRequest(env, {
            method: req.method,
            token,
            range: url.searchParams.get('range'),
            start: url.searchParams.get('start'),
            end: url.searchParams.get('end'),
            compare: url.searchParams.get('compare'),
          })
        res.statusCode = result.status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(result.body))
      })
    },
  }
}

function competitorPlugin(env) {
  return {
    name: 'competitor-ads-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname !== '/api/competitor-ads' && pathname !== '/api/competitor-watchlist') return next()
        res.setHeader('Cache-Control', 'private, no-store')
        res.setHeader('Content-Type', 'application/json')
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const url = new URL(req.url, 'http://localhost')
        if (pathname === '/api/competitor-watchlist') {
          if (req.method === 'GET') {
            const result = await listCompetitors(env, token)
            res.statusCode = result.status
            res.end(JSON.stringify(result.body))
            return
          }
          if (req.method === 'POST') {
            const raw = await readRequestBody(req)
            const result = await saveCompetitor(env, token, JSON.parse(raw || '{}'))
            res.statusCode = result.status
            res.end(JSON.stringify(result.body))
            return
          }
          if (req.method === 'DELETE') {
            const result = await removeCompetitor(env, token, url.searchParams.get('id'))
            res.statusCode = result.status
            res.end(JSON.stringify(result.body))
            return
          }
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'method_not_allowed' }))
          return
        }
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'method_not_allowed' }))
          return
        }
        const gate = await assertTeam(env, token)
        if (!gate.ok) {
          res.statusCode = gate.status
          res.end(JSON.stringify({ error: gate.error }))
          return
        }
        const id = url.searchParams.get('id')
        const seed = SEED_COMPETITORS.find((row) => row.id === id)
        const body = await loadCompetitorAds({
          domain: url.searchParams.get('domain') || seed?.domain || '',
          name: url.searchParams.get('name') || seed?.name || '',
          tag: url.searchParams.get('tag') || seed?.tag || null,
          homepage: seed?.homepage || null,
          facebookUrl: seed?.facebookUrl || null,
          linkedinUrl: seed?.linkedinUrl || null,
        }, env, { token })
        res.statusCode = 200
        res.end(JSON.stringify(body))
      })
    },
  }
}

function orgStructurePlugin(env) {
  return {
    name: 'org-structure-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname !== '/api/org-structure') return next()
        res.setHeader('Cache-Control', 'private, no-store')
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const gate = await assertHoursAccess(env, token)
        if (!gate.ok) {
          res.statusCode = gate.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: gate.error }))
          return
        }
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(ORG_STRUCTURE_HTML)
      })
    },
  }
}

function teamPerformancePlugin(env) {
  return {
    name: 'team-performance-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '', 'http://localhost')
        if (url.pathname !== '/api/team-performance-data') return next()
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
          res.end()
          return
        }
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const gate = await assertHoursAccess(env, token)
        if (!gate.ok) {
          res.statusCode = gate.status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'private, no-store')
          res.end(JSON.stringify({ error: gate.error }))
          return
        }
        try {
          const data = await getTeamPerformance(env, url.searchParams.get('from') || '', token)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'private, no-store')
          res.end(JSON.stringify(data))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error.message || 'Tempo could not be loaded.' }))
        }
      })
    },
  }
}

function profitabilityPlugin(env) {
  return {
    name: 'profitability-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '', 'http://localhost')
        if (url.pathname !== '/api/profitability-data') return next()
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
          res.end()
          return
        }
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end()
          return
        }
        const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
        const gate = await assertProfitabilityAccess(env, token)
        if (!gate.ok) {
          res.statusCode = gate.status
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'private, no-store')
          res.end(JSON.stringify({ error: gate.error }))
          return
        }
        try {
          const slug = (url.searchParams.get('slug') || '').trim()
          const data = slug ? await getProfitabilityForSlug(env, slug, token) : await getProfitability(env, token)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'private, no-store')
          res.setHeader('Vary', 'Authorization')
          res.end(JSON.stringify(data))
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'private, no-store')
          res.end(JSON.stringify({ error: error.message || 'Tempo could not be loaded.' }))
        }
      })
    },
  }
}

function featurePriorityPlugin(env) {
  return {
    name: 'feature-priority-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0]
        if (pathname !== '/api/feature-priority') return next()
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end()
          return
        }
        try {
          const raw = await readRequestBody(req)
          const result = await writeFeaturePriority(env, JSON.parse(raw || '{}'))
          res.statusCode = result.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(result.body))
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Could not read that priority.' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
  plugins: [
    react(),
    featurePriorityPlugin(env),
    teamPerformancePlugin(env),
    orgStructurePlugin(env),
    profitabilityPlugin(env),
    hostingPlugin(env),
    websitesPlugin(env),
    billingPlugin(env),
    analyticsPlugin(env),
    competitorPlugin(env),
    // Generate version.json on build for detecting new deployments
    {
      name: 'generate-version',
      closeBundle() {
        const versionInfo = {
          version: buildVersion,
          buildTime: new Date().toISOString(),
        }
        fs.writeFileSync(
          path.resolve(__dirname, 'dist/version.json'),
          JSON.stringify(versionInfo)
        )
        console.log(`\n✅ Generated version.json: ${buildVersion}\n`)
      }
    }
  ],
  define: {
    // Inject build version into the app
    '__APP_VERSION__': JSON.stringify(buildVersion),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // Disable sourcemaps in production for faster builds
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Add hash to filenames for better cache busting
        entryFileNames: `assets/[name]-[hash].js`,
        chunkFileNames: `assets/[name]-[hash].js`,
        assetFileNames: `assets/[name]-[hash].[ext]`,
        manualChunks: {
          // Vendor chunks - split large dependencies
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['framer-motion', 'lucide-react'],
          'vendor-supabase': ['@supabase/supabase-js'],
          // Export libraries - only loaded when needed
          'vendor-export': ['xlsx', 'jspdf', 'jspdf-autotable'],
          'vendor-dnd': ['@hello-pangea/dnd'],
        },
      },
    },
  },
  }
})
