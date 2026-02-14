import { Hono } from "hono";
import { LEADERBOARD_URL } from "../config";
import { getLeaderboard } from "../index";
import type { AgentInfo, Meta } from "../types/leaderboard";

const app = new Hono();

app.get("/", async (c) => {
	const { entries, cachedAt } = await getLeaderboard();

	const agentMap = new Map<string, AgentInfo>();
	for (const entry of entries) {
		const existing = agentMap.get(entry.agent);
		if (existing) {
			existing.entries++;
			if (entry.rank < existing.bestRank) {
				existing.bestRank = entry.rank;
				existing.bestAccuracy = entry.accuracy;
			}
		} else {
			agentMap.set(entry.agent, {
				agent: entry.agent,
				organization: entry.agentOrganization,
				entries: 1,
				bestRank: entry.rank,
				bestAccuracy: entry.accuracy,
			});
		}
	}

	const data = Array.from(agentMap.values()).sort(
		(a, b) => a.bestRank - b.bestRank,
	);
	const meta: Meta = {
		total: data.length,
		cachedAt: cachedAt.toISOString(),
		source: LEADERBOARD_URL,
	};
	return c.json({ data, meta });
});

export default app;
