import { Hono } from "hono";
import { LEADERBOARD_URL } from "../config";
import { getLeaderboard } from "../index";
import type { Meta, ModelInfo } from "../types/leaderboard";

const app = new Hono();

app.get("/", async (c) => {
	const { entries, cachedAt } = await getLeaderboard();

	const modelMap = new Map<string, ModelInfo>();
	for (const entry of entries) {
		const modelKey = entry.model.join(", ");
		const existing = modelMap.get(modelKey);
		if (existing) {
			existing.entries++;
			if (entry.rank < existing.bestRank) {
				existing.bestRank = entry.rank;
				existing.bestAccuracy = entry.accuracy;
			}
			// Merge organizations
			for (const org of entry.modelOrganization) {
				if (!existing.organizations.includes(org)) {
					existing.organizations.push(org);
				}
			}
		} else {
			modelMap.set(modelKey, {
				model: modelKey,
				organizations: [...entry.modelOrganization],
				entries: 1,
				bestRank: entry.rank,
				bestAccuracy: entry.accuracy,
			});
		}
	}

	const data = Array.from(modelMap.values()).sort(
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
