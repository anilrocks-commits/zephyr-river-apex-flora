import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Flag } from "lucide-react";
import { ProgramNav } from "@/components/layout/ProgramNav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useMyList } from "@/lib/my-list";

function ListSync() {
  const { user, isPending } = useCurrentUserState();
  const reload = useMyList((s) => s.reload);
  const userId = user?.id;
  useEffect(() => {
    if (isPending) return;
    if (!userId) {
      useMyList.setState({ programs: [], pending: [], ready: true, loading: false });
      return;
    }
    void reload();
  }, [isPending, userId, reload]);
  return null;
}

export function AppShell({
  children,
  activeId,
}: {
  children: ReactNode;
  activeId?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-bg text-fg">
      <ListSync />
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-bg/90 px-3 py-3 backdrop-blur-sm sm:px-5">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open programs">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <div className="px-4 pb-2 pt-5 font-display text-lg font-medium">
              Your list
            </div>
            <ScrollArea className="h-[calc(100%-4rem)]">
              <ProgramNav activeId={activeId} onNavigate={() => setOpen(false)} />
            </ScrollArea>
          </SheetContent>
        </Sheet>

        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-md bg-surface-2 text-accent">
            <Flag className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-medium leading-none tracking-tight">
              Arjun Golf
            </span>
            <span className="mt-0.5 hidden text-[11px] text-subtle sm:block">
              2027 recruiting intelligence
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/model"
            className="rounded-md px-3 py-2 text-xs text-muted hover:text-fg"
          >
            Model
          </Link>
          <UserButton />
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-[3.35rem] hidden h-[calc(100vh-3.35rem)] w-64 shrink-0 border-r border-border bg-surface lg:block">
          <ScrollArea className="h-full">
            <div className="px-3 pt-4">
              <Link
                to="/"
                className="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-fg"
              >
                Watch list
              </Link>
            </div>
            <ProgramNav activeId={activeId} />
          </ScrollArea>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
