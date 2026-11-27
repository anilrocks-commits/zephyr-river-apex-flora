/**
 * After the nightly Clippd scrape, move queued schools that now have a
 * scorecard into the shared catalog and drop them from the queue.
 */
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { loadExtraTeams, loadPending, mergeTeams, takeReadyPending } from "./watchlist.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = (name) => join(root, "public/data", name);

function readJson(name) {
  return JSON.parse(readFileSync(data(name), "utf8"));
}

function writeJson(name, value) {
  writeFileSync(data(name), `${JSON.stringify(value, null, 2)}\n`);
}

async function lookupSchool(clippdId) {
  try {
    const res = await fetch(`https://scoreboard.clippd.com/teams/${clippdId}`, {
      headers: { "User-Agent": "arjun-golf-watchlist" },
      redirect: "follow",
    });
    if (!res.ok) return {};
    const html = await res.text();
    const named =
      html.match(/"teamName"\s*:\s*"([^"\\]+)"/) ||
      html.match(/"schoolName"\s*:\s*"([^"\\]+)"/);
    const name = named ? named[1].replace(/\\u0026/g, "&").trim() : "";
    const div = /NCAA Division III/i.test(html) ? "D3" : /NCAA Division I/i.test(html) ? "D1" : "";
    return { name, div };
  } catch {
    return {};
  }
}

const pending = loadPending();
const liveFile = readJson("live-results.json");
const { ready, still } = takeReadyPending(pending, liveFile.teams || {});
if (!ready.length) {
  console.log("No queued colleges ready to promote");
  process.exit(0);
}

let extra = loadExtraTeams();
for (const { pending: item } of ready) {
  const looked = await lookupSchool(item.clippdId);
  const live = liveFile.teams?.[item.id];
  const name =
    looked.name ||
    (live?.name && live.name !== "Queued college" ? live.name : `Clippd ${item.clippdId}`);
  const div = looked.div || (item.div === "D3" ? "D3" : "D1");
  extra = mergeTeams(extra, [
    {
      id: item.id,
      name,
      div,
      clippdId: String(item.clippdId),
      aliases: [String(name).toLowerCase()],
    },
  ]);
  if (live) live.name = name;
  console.log(`Promoted ${name} (${item.clippdId})`);
}

writeJson("extra-teams.json", { teams: extra });
writeJson("pending-colleges.json", { teams: still });
writeJson("live-results.json", liveFile);
console.log(`Queue left: ${still.length}`);
