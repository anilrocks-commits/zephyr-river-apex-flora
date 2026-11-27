import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { TeamView } from "@/components/team/TeamView";
import { SignInCard } from "@/components/auth/SignInCard";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useMyList } from "@/lib/my-list";
import { useRawProgram } from "@/lib/watchlist";

export const Route = createFileRoute("/team/$id")({ component: TeamPage });

function TeamPage() {
  const { id } = Route.useParams();
  const { user, isPending } = useCurrentUserState();
  const ready = useMyList((s) => s.ready);
  const pending = useMyList((s) => s.pending.find((item) => item.programId === id));
  const program = useRawProgram(id);

  if (isPending || (user && !ready)) {
    return (
      <AppShell>
        <p className="mx-auto max-w-lg py-16 text-center text-sm text-muted">Loading program…</p>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="py-10">
          <SignInCard />
        </div>
      </AppShell>
    );
  }

  if (pending && !program) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg py-16 text-center">
          <h1 className="font-display text-2xl">Clippd {pending.clippdTeamId}</h1>
          <p className="mt-2 text-sm text-muted">
            This school is on your list. Roster and scores will show within 24 hours.
          </p>
          <Link to="/" className="mt-4 inline-block text-sm text-accent hover:underline">
            Back to watch list
          </Link>
        </div>
      </AppShell>
    );
  }

  if (!program) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg py-16 text-center">
          <h1 className="font-display text-2xl">Not on your list</h1>
          <p className="mt-2 text-sm text-muted">
            Search the watch list. If the school is already on file it opens immediately.
          </p>
          <Link to="/" className="mt-4 inline-block text-sm text-accent hover:underline">
            Back to watch list
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell activeId={program.id}>
      <TeamView program={program} />
    </AppShell>
  );
}
