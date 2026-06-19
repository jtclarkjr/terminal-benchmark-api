import { Hono } from 'hono'
import { getLeaderboard } from '../leaderboard'
import { createMeta, resolveLeaderboardVersion } from './versioning'

const app = new Hono()

app.get('/', async (c) => {
  const version = resolveLeaderboardVersion(c.req.query('version'))
  if (!version.ok) return c.json(version.error, 400)

  const { entries, cachedAt } = await getLeaderboard(version.version)
  const meta = createMeta(entries.length, cachedAt, version.version)
  return c.json({ data: entries, meta })
})

app.get('/:rank', async (c) => {
  const rankParam = c.req.param('rank')
  if (!/^[1-9]\d*$/.test(rankParam)) {
    return c.json({ error: 'Invalid rank — must be a positive integer' }, 400)
  }
  const rank = Number(rankParam)

  const version = resolveLeaderboardVersion(c.req.query('version'))
  if (!version.ok) return c.json(version.error, 400)

  const { entries, cachedAt } = await getLeaderboard(version.version)

  const entry = entries.find((e) => e.rank === rank)
  if (!entry) {
    return c.json({ error: `No entry found for rank ${rank}` }, 404)
  }

  const meta = createMeta(entries.length, cachedAt, version.version)
  return c.json({ data: entry, meta })
})

export default app
