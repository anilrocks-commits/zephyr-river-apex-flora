import extraFile from "../../public/data/extra-teams.json";
import { PROGRAMS } from "@/data/programs";
import type { Division, Program } from "@/data/types";
import type { CatalogEntry } from "@/lib/catalog-search";
import { withCommits } from "@/lib/commits";
import { withLiveResults } from "@/lib/live";

type ExtraPin = {
  id: string;
  name: string;
  div?: string;
  clippdId: string;
  aliases?: string[];
};

const EXTRA: ExtraPin[] = (
  Array.isArray(extraFile) ? extraFile : extraFile.teams || []
) as ExtraPin[];

function clippdOf(program: Program): string | null {
  return program.clippdTeamId || program.clippd.match(/teams\/(\d+)/)?.[1] || null;
}

function asDiv(value: string | undefined): Division {
  return value === "D3" ? "D3" : "D1";
}

export function programFromPin(pin: ExtraPin): Program {
  const id = String(pin.clippdId);
  return {
    id: pin.id,
    name: pin.name,
    short: pin.name,
    div: asDiv(pin.div),
    conf: "",
    coach: "",
    clippd: `https://scoreboard.clippd.com/teams/${id}`,
    clippdSchedule: `https://scoreboard.clippd.com/teams/${id}/schedule`,
    rosterUrl: `https://scoreboard.clippd.com/teams/${id}/roster`,
    seniors: null,
    intel: "",
    players: [],
    events: [],
    insights: [],
    custom: true,
    clippdTeamId: id,
  };
}

/** Every school the scrapers already know, built-ins first. */
export function catalogPrograms(): Program[] {
  const byId = new Map<string, Program>();
  const clips = new Set<string>();
  for (const program of PROGRAMS) {
    byId.set(program.id, program);
    const clippdId = clippdOf(program);
    if (clippdId) clips.add(clippdId);
  }
  for (const pin of EXTRA) {
    if (!pin?.id || !pin.clippdId) continue;
    if (byId.has(pin.id) || clips.has(String(pin.clippdId))) continue;
    byId.set(pin.id, programFromPin(pin));
    clips.add(String(pin.clippdId));
  }
  return [...byId.values()];
}

export function catalogEntries(): CatalogEntry[] {
  const aliases = new Map(EXTRA.map((pin) => [pin.id, pin.aliases || []]));
  return catalogPrograms().map((program) => ({
    id: program.id,
    name: program.name,
    short: program.short,
    div: program.div,
    clippdTeamId: clippdOf(program),
    aliases: aliases.get(program.id) || [],
  }));
}

export function hydrateCatalogProgram(program: Program): Program {
  return withCommits(withLiveResults(program));
}

export function catalogProgramById(id: string): Program | undefined {
  return catalogPrograms().find((program) => program.id === id);
}

export function catalogProgramByClippd(clippdTeamId: string): Program | undefined {
  return catalogPrograms().find((program) => clippdOf(program) === clippdTeamId);
}
