import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { DEFAULT_LEADERBOARD_VERSION, PORT, SUPPORTED_LEADERBOARD_VERSIONS } from './config'
import { rateLimiter } from './middleware/rate-limit'
import { openapi, swaggerHtml } from './openapi'
import agentRoutes from './routes/agents'
import leaderboardRoutes from './routes/leaderboard'
import modelRoutes from './routes/models'

export { getLeaderboard } from './leaderboard'

// App
const app = new Hono()

app.use('*', cors())
app.use('*', rateLimiter)

app.get('/openapi.json', (c) => c.json(openapi))
app.get('/docs', (c) => c.html(swaggerHtml))

app.get('/', (c) =>
  c.json({
    name: 'terminal-benchmark-api',
    version: '2.2.0',
    docs: '/docs',
    openapi: '/openapi.json',
    defaultLeaderboardVersion: DEFAULT_LEADERBOARD_VERSION,
    supportedLeaderboardVersions: SUPPORTED_LEADERBOARD_VERSIONS,
    endpoints: ['/api/leaderboard', '/api/leaderboard/:rank', '/api/agents', '/api/models'].map(
      (path) => `GET ${path}?version=${SUPPORTED_LEADERBOARD_VERSIONS.join('|')}`
    )
  })
)

app.route('/api/leaderboard', leaderboardRoutes)
app.route('/api/agents', agentRoutes)
app.route('/api/models', modelRoutes)

export default {
  port: PORT,
  hostname: '0.0.0.0',
  fetch: app.fetch
}

console.log(`Server running at http://0.0.0.0:${PORT}`)
