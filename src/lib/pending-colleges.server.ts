/**
 * Queue a Clippd team for the nightly scrape. The file lives in the repo
 * because the GitHub Action does not have the user database.
 */
const OWNER = "anilrocks-commits";
const REPO = "zephyr-river-apex-flora";
const PATH = "public/data/pending-colleges.json";
const BRANCH = "main";

export type PendingPin = {
  id: string;
  name: string;
  div: string;
  clippdId: string;
  url: string;
};

function token() {
  return (
    process.env.WATCHLIST_GITHUB_TOKEN ||
    process.env.GH_TOKEN ||
    process.env.GITHUB_TOKEN ||
    ""
  ).trim();
}

async function gh(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/vnd.github+json");
  headers.set("Authorization", `Bearer ${token()}`);
  headers.set("User-Agent", "arjun-golf-watchlist");
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  return fetch(`https://api.github.com${path}`, { ...init, headers });
}

function clean(team: PendingPin): PendingPin | null {
  const clippdId = String(team.clippdId || "").trim();
  const id = String(team.id || "").trim();
  if (!/^\d+$/.test(clippdId) || !id) return null;
  return {
    id,
    name: team.name || "Queued college",
    div: team.div === "D3" ? "D3" : "D1",
    clippdId,
    url: team.url || `https://scoreboard.clippd.com/teams/${clippdId}`,
  };
}

async function readPending(): Promise<{ teams: PendingPin[]; sha: string | null }> {
  const res = await gh(`/repos/${OWNER}/${REPO}/contents/${PATH}?ref=${BRANCH}`);
  if (res.status === 404) return { teams: [], sha: null };
  if (!res.ok) throw new Error(`GitHub read ${res.status}`);
  const data = (await res.json()) as { content?: string; sha?: string };
  const text = Buffer.from(String(data.content || ""), "base64").toString("utf8");
  const parsed = JSON.parse(text) as { teams?: PendingPin[] } | PendingPin[];
  const teams = Array.isArray(parsed) ? parsed : parsed.teams || [];
  return { teams, sha: data.sha || null };
}

async function writePending(teams: PendingPin[], sha: string | null, message: string) {
  const body = `${JSON.stringify({ teams }, null, 2)}\n`;
  const res = await gh(`/repos/${OWNER}/${REPO}/contents/${PATH}`, {
    method: "PUT",
    body: JSON.stringify({
      message,
      content: Buffer.from(body).toString("base64"),
      branch: BRANCH,
      ...(sha ? { sha } : {}),
    }),
  });
  if (res.status === 409) return "conflict" as const;
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub write ${res.status}: ${err.slice(0, 180)}`);
  }
  return "ok" as const;
}

export async function queuePendingCollege(
  incoming: PendingPin,
): Promise<{ ok: boolean; reason?: string }> {
  const next = clean(incoming);
  if (!next) return { ok: false, reason: "bad-id" };
  if (!token()) return { ok: false, reason: "no-token" };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { teams, sha } = await readPending();
    if (teams.some((team) => team.clippdId === next.clippdId)) return { ok: true };
    const wrote = await writePending(
      [...teams, next],
      sha,
      `chore: queue ${next.clippdId} for the nightly scrape`,
    );
    if (wrote === "conflict") continue;
    return { ok: true };
  }
  return { ok: false, reason: "conflict" };
}

export async function dropPendingCollege(
  clippdId: string,
): Promise<{ ok: boolean; reason?: string }> {
  if (!/^\d+$/.test(clippdId)) return { ok: false, reason: "bad-id" };
  if (!token()) return { ok: false, reason: "no-token" };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { teams, sha } = await readPending();
    const next = teams.filter((team) => team.clippdId !== clippdId);
    if (next.length === teams.length) return { ok: true };
    const wrote = await writePending(next, sha, `chore: drop queued college ${clippdId}`);
    if (wrote === "conflict") continue;
    return { ok: true };
  }
  return { ok: false, reason: "conflict" };
}
