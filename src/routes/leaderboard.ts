import { Hono } from "hono";
import { LEADERBOARD_URL } from "../config";
import { getLeaderboard } from "../index";
import type { Meta } from "../types/leaderboard";

const app = new Hono();

app.get("/", async (c) => {
	const { entries, cachedAt } = await getLeaderboard();
	const meta: Meta = {
		total: entries.length,
		cachedAt: cachedAt.toISOString(),
		source: LEADERBOARD_URL,
	};
	return c.json({ data: entries, meta });
});

app.get("/:rank", async (c) => {
	const rank = parseInt(c.req.param("rank"), 10);
	if (Number.isNaN(rank) || rank < 1) {
		return c.json({ error: "Invalid rank — must be a positive integer" }, 400);
	}

	const { entries, cachedAt } = await getLeaderboard();

	const entry = entries.find((e) => e.rank === rank);
	if (!entry) {
		return c.json({ error: `No entry found for rank ${rank}` }, 404);
	}

	const meta: Meta = {
		total: entries.length,
		cachedAt: cachedAt.toISOString(),
		source: LEADERBOARD_URL,
	};
	return c.json({ data: entry, meta });
});

export default app;
