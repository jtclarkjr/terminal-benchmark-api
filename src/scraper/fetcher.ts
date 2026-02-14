import { LEADERBOARD_URL } from "../config";

export async function fetchLeaderboardHtml(): Promise<string> {
	const res = await fetch(LEADERBOARD_URL, {
		headers: {
			"User-Agent": "terminal-benchmark-api/2.0",
		},
	});
	if (!res.ok) {
		throw new Error(
			`Failed to fetch leaderboard: ${res.status} ${res.statusText}`,
		);
	}
	return res.text();
}
