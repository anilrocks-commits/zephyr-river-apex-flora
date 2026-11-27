import { Link } from "@tanstack/react-router";
import { openingForecast, opportunityScore, allMetrics } from "@/lib/model";
import { formatScraped } from "@/lib/live";
import { useWatchlist } from "@/lib/watchlist";
import { useMyList } from "@/lib/my-list";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { Badge } from "@/components/ui/badge";
import { AddCollege } from "@/components/overview/AddCollege";
import { SignInCard } from "@/components/auth/SignInCard";

export function Watchlist() {
  const { user, isPending } = useCurrentUserState();
  const programs = useWatchlist();
  const pending = useMyList((s) => s.pending);
  const ready = useMyList((s) => s.ready);
  const ranked = [...programs].sort(
    (a, b) => opportunityScore(b) - opportunityScore(a),
  );
  const live = programs.filter((p) => p.events.some((e) => e.status === "live"));
  const scrapedAt = programs.find((p) => p.clippdScrapedAt)?.clippdScrapedAt;

  if (isPending || (user && !ready)) {
    return <p className="py-16 text-center text-sm text-muted">Loading your list…</p>;
  }
  if (!user) {
    return (
      <div className="mx-auto max-w-5xl py-10">
        <SignInCard />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 pb-16">
      <header>
        <p className="text-xs uppercase tracking-[0.16em] text-subtle">2027 class</p>
        <h1 className="mt-1 font-display text-4xl font-medium tracking-tight text-fg">
          Your watch list
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Scores are shared. If a school has already been scraped, adding it opens
          the page immediately. A new Clippd link is queued and filled in within
          24 hours.
        </p>
        {scrapedAt ? (
          <p className="mt-2 text-[11px] text-subtle">
            Clippd schedule {formatScraped(scrapedAt)}
          </p>
        ) : null}
      </header>

      <AddCollege />

      {programs.length === 0 && pending.length === 0 ? (
        <p className="text-sm text-muted">
          Nothing here yet. Search for a college above, for example Kennesaw or UCSB.
        </p>
      ) : null}

      {live.length > 0 ? (
        <section>
          <h2 className="text-[10px] font-medium uppercase tracking-[0.14em] text-subtle">
            Live this week
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {live.map((p) => {
              const event = p.events.find((e) => e.status === "live");
              return (
                <Link
                  key={p.id}
                  to="/team/$id"
                  params={{ id: p.id }}
                  className="rounded-xl bg-surface px-4 py-4 shadow-[var(--shadow-border)] transition-colors duration-150 hover:bg-surface-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-fg">{p.short}</span>
                    <Badge variant="live">Live</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{event?.name}</p>
                  <p className="mt-1 text-xs text-subtle">{event?.venue}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {pending.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {pending.map((item) => (
            <div
              key={item.programId}
              className="rounded-xl bg-surface p-5 shadow-[var(--shadow-border)]"
            >
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-medium text-fg">
                  Clippd {item.clippdTeamId}
                </h2>
                <Badge variant="warn">Queued</Badge>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Added to your list. Roster and scores will show within 24 hours.
              </p>
            </div>
          ))}
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2">
        {ranked.map((p) => {
          const f = openingForecast(p);
          const metrics = allMetrics(p);
          const liveEvent = p.events.find((e) => e.status === "live");
          const lastComplete = p.events.find(
            (e) => e.status === "complete" || e.status === "historical",
          );
          const vacate = p.events.some((e) => e.scores.length > 0)
            ? metrics.filter((m) => m.likelyVacates).length
            : null;
          const topInsight = p.insights[0];
          return (
            <Link
              key={p.id}
              to="/team/$id"
              params={{ id: p.id }}
              className="flex flex-col rounded-xl bg-surface p-5 shadow-[var(--shadow-border)] transition-colors duration-150 hover:bg-surface-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-medium text-fg">{p.name}</h2>
                    <Badge variant={p.div === "D3" ? "default" : "accent"}>{p.div}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {p.conf || "College golf"}
                    {p.coach ? (
                      <>
                        <span className="mx-2 text-subtle">·</span>
                        {p.coach}
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl tabular-nums text-fg">
                    {f.rangeLabel}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                    openings
                  </div>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                {topInsight?.title ?? (p.intel || "Scores on file from the shared scrape.")}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-subtle">
                {liveEvent ? (
                  <span className="text-under">Live · {liveEvent.name}</span>
                ) : lastComplete ? (
                  <span>
                    Last card · {lastComplete.name}
                    {lastComplete.teamPlace ? ` · ${lastComplete.teamPlace}` : ""}
                  </span>
                ) : (
                  <span>Awaiting first fall card</span>
                )}
                <span className="ml-auto font-mono tabular-nums">
                  {vacate == null ? "Awaiting lineups" : `${vacate} likely vacate`}
                </span>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
