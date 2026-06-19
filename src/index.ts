import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { DEFAULT_LEADERBOARD_VERSION, PORT, SUPPORTED_LEADERBOARD_VERSIONS } from './config'
import { rateLimiter } from './middleware/rate-limit'
import agentRoutes from './routes/agents'
import leaderboardRoutes from './routes/leaderboard'
import modelRoutes from './routes/models'

export { getLeaderboard } from './leaderboard'

// App
const app = new Hono()

app.use('*', cors())
app.use('*', rateLimiter)

app.get('/', (c) =>
  c.json({
    name: 'terminal-benchmark-api',
    version: '2.1.0',
    defaultLeaderboardVersion: DEFAULT_LEADERBOARD_VERSION,
    supportedLeaderboardVersions: SUPPORTED_LEADERBOARD_VERSIONS,
    endpoints: [
      'GET /api/leaderboard?version=2.0|2.1',
      'GET /api/leaderboard/:rank',
      'GET /api/agents?version=2.0|2.1',
      'GET /api/models?version=2.0|2.1'
    ]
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
