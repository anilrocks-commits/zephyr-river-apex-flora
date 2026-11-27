import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseClippdTeamId,
  resolveClippdRequest,
  searchCatalog,
  type CatalogEntry,
} from "./catalog-search.ts";

const ENTRIES: CatalogEntry[] = [
  {
    id: "ksu",
    name: "Kennesaw State",
    short: "KSU",
    div: "D1",
    clippdTeamId: "4172",
    aliases: ["kennesaw state university"],
  },
  {
    id: "ucsb",
    name: "UC Santa Barbara",
    short: "UCSB",
    div: "D1",
    clippdTeamId: "2520",
    aliases: ["gauchos"],
  },
  {
    id: "c2485",
    name: "Texas State",
    short: "Texas State",
    div: "D1",
    clippdTeamId: "2485",
    aliases: ["texas state university"],
  },
];

test("search finds a school already on file by name or short name", () => {
  assert.equal(searchCatalog("kennesaw", ENTRIES)[0]?.id, "ksu");
  assert.equal(searchCatalog("ucsb", ENTRIES)[0]?.id, "ucsb");
  assert.equal(searchCatalog("texas state", ENTRIES)[0]?.id, "c2485");
  assert.deepEqual(searchCatalog("q", ENTRIES), []);
});

test("a known Clippd id is an instant add and a new one is queued", () => {
  assert.deepEqual(resolveClippdRequest("4172", ENTRIES), { kind: "ready", id: "ksu" });
  assert.deepEqual(resolveClippdRequest("999111", ENTRIES), { kind: "queue", id: "c999111" });
});

test("Clippd team URLs and bare ids both parse", () => {
  assert.equal(parseClippdTeamId("https://scoreboard.clippd.com/teams/3916/roster"), "3916");
  assert.equal(parseClippdTeamId("3916"), "3916");
  assert.equal(parseClippdTeamId("kennesaw"), null);
});
