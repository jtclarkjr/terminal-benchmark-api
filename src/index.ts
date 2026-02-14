import { Hono } from "hono";
import { cors } from "hono/cors";
import { Cache } from "./cache/cache";
import { CACHE_TTL_MS, PORT } from "./config";
import agentRoutes from "./routes/agents";
import leaderboardRoutes from "./routes/leaderboard";
import modelRoutes from "./routes/models";
import { fetchLeaderboardHtml } from "./scraper/fetcher";
import { extractRows, transformRows } from "./scraper/parser";
import type { LeaderboardEntry } from "./types/leaderboard";

// Shared cache
const cache = new Cache<LeaderboardEntry[]>(CACHE_TTL_MS);

export async function getLeaderboard(): Promise<{
	entries: LeaderboardEntry[];
	cachedAt: Date;
}> {
	const cached = cache.get();
	if (cached) return { entries: cached.data, cachedAt: cached.cachedAt };

	const html = await fetchLeaderboardHtml();
	const rows = extractRows(html);
	const entries = transformRows(rows);
	const cachedAt = cache.set(entries);
	return { entries, cachedAt };
}

// App
const app = new Hono();

app.use("*", cors());

app.get("/", (c) =>
	c.json({
		name: "terminal-benchmark-api",
		version: "2.0.0",
		endpoints: [
			"GET /api/leaderboard",
			"GET /api/leaderboard/:rank",
			"GET /api/agents",
			"GET /api/models",
		],
	}),
);

app.route("/api/leaderboard", leaderboardRoutes);
app.route("/api/agents", agentRoutes);
app.route("/api/models", modelRoutes);

export default {
	port: PORT,
	hostname: "0.0.0.0",
	fetch: app.fetch,
};

console.log(`Server running at http://0.0.0.0:${PORT}`);
