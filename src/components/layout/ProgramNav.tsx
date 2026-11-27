import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Star } from "lucide-react";
import { openingForecast } from "@/lib/model";
import { useWatchlist } from "@/lib/watchlist";
import { useMyList } from "@/lib/my-list";
import { Badge } from "@/components/ui/badge";
import { useIntelStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Program } from "@/data/types";

export function ProgramNav({
  activeId,
  onNavigate,
}: {
  activeId?: string;
  onNavigate?: () => void;
}) {
  const starred = useIntelStore((s) => s.starred);
  const programs = useWatchlist();
  const pending = useMyList((s) => s.pending);
  const removeProgram = useMyList((s) => s.remove);
  const setOrder = useMyList((s) => s.setOrder);
  const [editing, setEditing] = useState(false);

  const d1 = programs.filter((p) => p.div !== "D3");
  const d3 = programs.filter((p) => p.div === "D3");

  function move(list: Program[], id: string, dir: -1 | 1) {
    const group = list.map((program) => program.id);
    const from = group.indexOf(id);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= group.length) return;
    const order = programs.map((program) => program.id);
    const a = order.indexOf(group[from]);
    const b = order.indexOf(group[to]);
    if (a < 0 || b < 0) return;
    [order[a], order[b]] = [order[b], order[a]];
    void setOrder(order);
  }

  return (
    <nav className="flex flex-col gap-1 px-2 pb-8">
      <div className="flex items-center justify-between px-3 pt-1">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">
          Your list
        </span>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="rounded-md px-2 py-1 text-[11px] text-muted hover:bg-surface-2 hover:text-fg"
        >
          {editing ? "Done" : "Edit list"}
        </button>
      </div>
      {programs.length === 0 && pending.length === 0 ? (
        <p className="px-3 py-2 text-[11px] leading-relaxed text-subtle">
          Search on the watch list to add a college.
        </p>
      ) : null}
      {d1.length > 0 ? (
        <Group label="Division I">
          {d1.map((p) => (
            <NavItem
              key={p.id}
              program={p}
              active={activeId === p.id}
              starred={starred.includes(p.id)}
              editing={editing}
              canUp={d1[0]?.id !== p.id}
              canDown={d1[d1.length - 1]?.id !== p.id}
              onMove={(id, dir) => move(d1, id, dir)}
              onRemove={() => void removeProgram(p.id)}
              onNavigate={onNavigate}
            />
          ))}
        </Group>
      ) : null}
      {d3.length > 0 ? (
        <Group label="Division III">
          {d3.map((p) => (
            <NavItem
              key={p.id}
              program={p}
              active={activeId === p.id}
              starred={starred.includes(p.id)}
              editing={editing}
              canUp={d3[0]?.id !== p.id}
              canDown={d3[d3.length - 1]?.id !== p.id}
              onMove={(id, dir) => move(d3, id, dir)}
              onRemove={() => void removeProgram(p.id)}
              onNavigate={onNavigate}
            />
          ))}
        </Group>
      ) : null}
      {pending.length > 0 ? (
        <Group label="Queued">
          {pending.map((item) => (
            <div key={item.programId} className="px-3 py-2 text-sm text-muted">
              <div className="truncate">Clippd {item.clippdTeamId}</div>
              <div className="text-[11px] text-subtle">Within 24 hours</div>
              {editing ? (
                <button
                  type="button"
                  className="text-[11px] text-over hover:underline"
                  onClick={() => void removeProgram(item.programId)}
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
        </Group>
      ) : null}
    </nav>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-2">
      <div className="px-3 pb-1.5 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">
        {label}
      </div>
      {children}
    </div>
  );
}

function NavItem({
  program,
  active,
  starred,
  editing,
  canUp,
  canDown,
  onMove,
  onRemove,
  onNavigate,
}: {
  program: Program;
  active: boolean;
  starred: boolean;
  editing: boolean;
  canUp: boolean;
  canDown: boolean;
  onMove: (id: string, dir: -1 | 1) => void;
  onRemove: () => void;
  onNavigate?: () => void;
}) {
  const forecast = openingForecast(program);
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-lg pr-1",
        active ? "bg-surface-2" : "hover:bg-surface-2/70",
      )}
    >
      <Link
        to="/team/$id"
        params={{ id: program.id }}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm text-fg">{program.short}</span>
            {starred ? <Star className="size-3 fill-accent text-accent" /> : null}
          </span>
          <span className="block text-[11px] text-subtle">{forecast.rangeLabel}</span>
        </span>
        <Badge variant={program.div === "D3" ? "default" : "accent"}>{program.div}</Badge>
      </Link>
      {editing ? (
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            aria-label="Move up"
            disabled={!canUp}
            onClick={() => onMove(program.id, -1)}
            className="rounded p-1 text-muted hover:text-fg disabled:opacity-30"
          >
            <ChevronUp className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move down"
            disabled={!canDown}
            onClick={() => onMove(program.id, 1)}
            className="rounded p-1 text-muted hover:text-fg disabled:opacity-30"
          >
            <ChevronDown className="size-3.5" />
          </button>
          <button
            type="button"
            className="px-1 text-[11px] text-over hover:underline"
            onClick={onRemove}
          >
            Remove
          </button>
        </div>
      ) : null}
    </div>
  );
}
