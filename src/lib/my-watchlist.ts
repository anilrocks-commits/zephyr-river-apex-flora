import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  catalogEntries,
  catalogProgramByClippd,
  catalogProgramById,
  hydrateCatalogProgram,
} from "@/lib/catalog";
import {
  parseClippdTeamId,
  resolveClippdRequest,
  searchCatalog,
  type CatalogEntry,
} from "@/lib/catalog-search";
import type { Program } from "@/data/types";

export type PendingCollege = {
  programId: string;
  clippdTeamId: string;
  url: string;
};

export type WatchlistView = {
  programs: Program[];
  pending: PendingCollege[];
};

type WatchRow = {
  program_id: string;
  clippd_team_id: string | null;
  position: number;
};

type RequestRow = {
  program_id: string;
  clippd_team_id: string;
  url: string;
};

async function nextPosition(userId: string): Promise<number> {
  const sql = await getSql();
  const rows = await sql<{ pos: number }>`
    select coalesce(max(position), 0)::int as pos
    from watchlist_item
    where user_id = ${userId}
  `;
  return (rows[0]?.pos ?? 0) + 1;
}

async function remember(
  userId: string,
  programId: string,
  clippdTeamId: string | null,
) {
  const sql = await getSql();
  const position = await nextPosition(userId);
  await sql`
    insert into watchlist_item (user_id, program_id, clippd_team_id, position)
    values (${userId}, ${programId}, ${clippdTeamId}, ${position})
    on conflict (user_id, program_id) do nothing
  `;
}

export const listMyWatchlist = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<WatchlistView> => {
    const sql = await getSql();
    const userId = context.userId;
    const rows = await sql<WatchRow>`
      select program_id, clippd_team_id, position
      from watchlist_item
      where user_id = ${userId}
      order by position, created_at
    `;
    const requests = await sql<RequestRow>`
      select program_id, clippd_team_id, url
      from college_request
      where user_id = ${userId}
      order by created_at
    `;
    const programs: Program[] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      const program =
        catalogProgramById(row.program_id) ||
        (row.clippd_team_id ? catalogProgramByClippd(row.clippd_team_id) : undefined);
      if (!program || seen.has(program.id)) continue;
      seen.add(program.id);
      programs.push(hydrateCatalogProgram(program));
    }
    const pending = requests
      .filter((row) => !catalogProgramByClippd(row.clippd_team_id))
      .map((row) => ({
        programId: row.program_id,
        clippdTeamId: row.clippd_team_id,
        url: row.url,
      }));
    return { programs, pending };
  });

export const searchColleges = createServerFn({ method: "POST" })
  .validator((query: string) => String(query || "").trim())
  .middleware([authMiddleware])
  .handler(async ({ data }): Promise<CatalogEntry[]> => {
    return searchCatalog(data, catalogEntries());
  });

export const addCatalogCollege = createServerFn({ method: "POST" })
  .validator((programId: string) => {
    const id = String(programId || "").trim();
    if (!id) throw new Error("Choose a college");
    return id;
  })
  .middleware([authMiddleware])
  .handler(async ({ context, data: programId }) => {
    const program = catalogProgramById(programId);
    if (!program) throw new Error("That college is not on file yet");
    const clippdId =
      program.clippdTeamId || program.clippd.match(/teams\/(\d+)/)?.[1] || null;
    await remember(context.userId, program.id, clippdId);
    return { programId: program.id };
  });

export const requestCollege = createServerFn({ method: "POST" })
  .validator((url: string) => String(url || "").trim())
  .middleware([authMiddleware])
  .handler(async ({ context, data: input }) => {
    const clippdId = parseClippdTeamId(input);
    if (!clippdId) {
      throw new Error("Paste a Clippd team URL, like https://scoreboard.clippd.com/teams/3916");
    }
    const decision = resolveClippdRequest(clippdId, catalogEntries());
    if (decision.kind === "ready") {
      const program = catalogProgramById(decision.id);
      await remember(context.userId, decision.id, clippdId);
      return {
        status: "ready" as const,
        programId: decision.id,
        name: program?.name || "College",
        message: "Added from the scores already on file.",
      };
    }
    const url = `https://scoreboard.clippd.com/teams/${clippdId}`;
    const sql = await getSql();
    await remember(context.userId, decision.id, clippdId);
    await sql`
      insert into college_request (user_id, clippd_team_id, program_id, url)
      values (${context.userId}, ${clippdId}, ${decision.id}, ${url})
      on conflict (user_id, clippd_team_id) do nothing
    `;
    let queued = false;
    try {
      const { queuePendingCollege } = await import("@/lib/pending-colleges.server");
      const pin = await queuePendingCollege({
        id: decision.id,
        name: "Queued college",
        div: "D1",
        clippdId,
        url,
      });
      queued = pin.ok;
    } catch {
      queued = false;
    }
    return {
      status: "pending" as const,
      programId: decision.id,
      name: `Clippd ${clippdId}`,
      message: queued
        ? "Added. Roster and scores will show on your list within 24 hours."
        : "Added to your list. The overnight scrape was not notified, so scores may take longer than 24 hours.",
    };
  });

export const removeFromWatchlist = createServerFn({ method: "POST" })
  .validator((programId: string) => {
    const id = String(programId || "").trim();
    if (!id) throw new Error("Missing college");
    return id;
  })
  .middleware([authMiddleware])
  .handler(async ({ context, data: programId }) => {
    const sql = await getSql();
    const userId = context.userId;
    const rows = await sql<{ clippd_team_id: string }>`
      select clippd_team_id from college_request
      where user_id = ${userId} and program_id = ${programId}
    `;
    await sql`
      delete from watchlist_item
      where user_id = ${userId} and program_id = ${programId}
    `;
    await sql`
      delete from college_request
      where user_id = ${userId} and program_id = ${programId}
    `;
    const clippdId = rows[0]?.clippd_team_id;
    if (clippdId) {
      const left = await sql<{ n: number }>`
        select count(*)::int as n from college_request
        where clippd_team_id = ${clippdId}
      `;
      if ((left[0]?.n ?? 0) === 0) {
        try {
          const { dropPendingCollege } = await import("@/lib/pending-colleges.server");
          await dropPendingCollege(clippdId);
        } catch {
          /* the user's row is already gone */
        }
      }
    }
    return { ok: true };
  });

export const reorderWatchlist = createServerFn({ method: "POST" })
  .validator((ids: string[]) => (Array.isArray(ids) ? ids.map((id) => String(id)) : []))
  .middleware([authMiddleware])
  .handler(async ({ context, data: ids }) => {
    const sql = await getSql();
    let position = 0;
    for (const id of ids) {
      position += 1;
      await sql`
        update watchlist_item
        set position = ${position}
        where user_id = ${context.userId} and program_id = ${id}
      `;
    }
    return { ok: true };
  });
