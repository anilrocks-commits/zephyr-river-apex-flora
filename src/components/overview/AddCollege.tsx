import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import type { CatalogEntry } from "@/lib/catalog-search";
import { searchColleges } from "@/lib/my-watchlist";
import { useMyList } from "@/lib/my-list";
import { Button } from "@/components/ui/button";

export function AddCollege() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CatalogEntry[]>([]);
  const [searched, setSearched] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const programs = useMyList((s) => s.programs);
  const pending = useMyList((s) => s.pending);
  const addProgram = useMyList((s) => s.addProgram);
  const queueUrl = useMyList((s) => s.queueUrl);
  const navigate = useNavigate();

  const owned = new Set([
    ...programs.map((program) => program.id),
    ...pending.map((item) => item.programId),
  ]);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setBusy(true);
    try {
      const found = await searchColleges({ data: query });
      setHits(found);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setBusy(false);
    }
  }

  async function onAdd(hit: CatalogEntry) {
    setError(null);
    setBusy(true);
    try {
      await addProgram(hit.id);
      setOpen(false);
      setQuery("");
      setHits([]);
      void navigate({ to: "/team/$id", params: { id: hit.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that college");
    } finally {
      setBusy(false);
    }
  }

  async function onQueue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await queueUrl(url);
      setNote(result.message);
      setUrl("");
      setQuery("");
      setHits([]);
      setSearched(false);
      if (result.status === "ready") setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not queue that college");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl bg-surface px-4 py-4 shadow-[var(--shadow-border)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-medium">Add a college</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Search the schools already on file. If it is not there, paste the
            Clippd team URL and it will be filled in within 24 hours.
          </p>
        </div>
        {!open ? (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus /> Add
          </Button>
        ) : null}
      </div>
      {open ? (
        <div className="mt-3 flex flex-col gap-3">
          <form onSubmit={onSearch} className="flex gap-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearched(false);
              }}
              placeholder="Kennesaw, UCSB, Texas State…"
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface-2 px-3 text-sm text-fg outline-none placeholder:text-subtle focus:border-accent"
            />
            <Button type="submit" size="sm" disabled={busy || query.trim().length < 2}>
              {busy ? "Searching…" : "Search"}
            </Button>
          </form>
          {hits.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {hits.map((hit) => (
                <li
                  key={hit.id}
                  className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-3 py-2"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-fg">{hit.name}</span>
                    <span className="text-[11px] text-subtle">{hit.div}</span>
                  </span>
                  {owned.has(hit.id) ? (
                    <span className="text-[11px] text-subtle">On your list</span>
                  ) : (
                    <Button type="button" size="sm" disabled={busy} onClick={() => onAdd(hit)}>
                      Add
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          {searched && hits.length === 0 ? (
            <form onSubmit={onQueue} className="flex flex-col gap-2">
              <p className="text-xs leading-relaxed text-muted">
                {query.trim()} is not on file yet. Paste the Clippd team URL. It
                will be added to your list and populated within 24 hours.
              </p>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://scoreboard.clippd.com/teams/3916"
                className="h-10 rounded-md border border-border bg-surface-2 px-3 text-sm text-fg outline-none placeholder:text-subtle focus:border-accent"
              />
              <Button type="submit" size="sm" disabled={busy || !url.trim()}>
                Queue for overnight
              </Button>
            </form>
          ) : null}
          {note ? <p className="text-xs text-under">{note}</p> : null}
          {error ? <p className="text-xs text-over">{error}</p> : null}
          <button
            type="button"
            className="self-start text-[11px] text-subtle hover:text-fg"
            onClick={() => {
              setOpen(false);
              setError(null);
              setNote(null);
            }}
          >
            Cancel
          </button>
        </div>
      ) : null}
    </div>
  );
}
