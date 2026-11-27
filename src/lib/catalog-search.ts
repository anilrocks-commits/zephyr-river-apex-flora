export type CatalogEntry = {
  id: string;
  name: string;
  short: string;
  div: "D1" | "D3";
  clippdTeamId: string | null;
  aliases: string[];
};

export function normCollege(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Best matches first. Empty when the query is too short to be useful. */
export function searchCatalog(query: string, entries: CatalogEntry[]): CatalogEntry[] {
  const q = normCollege(query);
  if (q.length < 2) return [];
  const scored: { entry: CatalogEntry; score: number }[] = [];
  for (const entry of entries) {
    const fields = [entry.name, entry.short, entry.id, ...entry.aliases];
    let score = 0;
    for (const field of fields) {
      const hay = normCollege(field);
      if (!hay) continue;
      if (hay === q) score = Math.max(score, 100);
      else if (hay.startsWith(q)) score = Math.max(score, 80);
      else if (hay.includes(q)) score = Math.max(score, 50);
    }
    if (score) scored.push({ entry, score });
  }
  scored.sort(
    (a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name),
  );
  return scored.slice(0, 8).map((row) => row.entry);
}

export function parseClippdTeamId(input: string): string | null {
  const raw = String(input || "").trim();
  if (!raw) return null;
  const fromUrl = raw.match(/clippd\.com\/teams\/(\d+)/i);
  if (fromUrl) return fromUrl[1];
  if (/^\d{3,6}$/.test(raw)) return raw;
  return null;
}

export function pendingProgramId(clippdTeamId: string): string {
  return `c${clippdTeamId}`;
}

/** A Clippd id already on file is an instant add. Anything else waits for the nightly scrape. */
export function resolveClippdRequest(
  clippdTeamId: string,
  entries: CatalogEntry[],
): { kind: "ready"; id: string } | { kind: "queue"; id: string } {
  const hit = entries.find((entry) => entry.clippdTeamId === clippdTeamId);
  if (hit) return { kind: "ready", id: hit.id };
  return { kind: "queue", id: pendingProgramId(clippdTeamId) };
}
