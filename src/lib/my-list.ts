import { create } from "zustand";
import type { Program } from "@/data/types";
import {
  addCatalogCollege,
  listMyWatchlist,
  removeFromWatchlist,
  reorderWatchlist,
  requestCollege,
  type PendingCollege,
} from "@/lib/my-watchlist";

type MyListState = {
  programs: Program[];
  pending: PendingCollege[];
  ready: boolean;
  loading: boolean;
  reload: () => Promise<void>;
  addProgram: (programId: string) => Promise<void>;
  queueUrl: (url: string) => Promise<{ status: "ready" | "pending"; message: string }>;
  remove: (programId: string) => Promise<void>;
  setOrder: (ids: string[]) => Promise<void>;
};

export const useMyList = create<MyListState>((set, get) => ({
  programs: [],
  pending: [],
  ready: false,
  loading: false,
  reload: async () => {
    set({ loading: true });
    try {
      const data = await listMyWatchlist();
      set({
        programs: data.programs,
        pending: data.pending,
        ready: true,
        loading: false,
      });
    } catch {
      set({ ready: true, loading: false });
    }
  },
  addProgram: async (programId) => {
    await addCatalogCollege({ data: programId });
    await get().reload();
  },
  queueUrl: async (url) => {
    const result = await requestCollege({ data: url });
    await get().reload();
    return { status: result.status, message: result.message };
  },
  remove: async (programId) => {
    set({
      programs: get().programs.filter((program) => program.id !== programId),
      pending: get().pending.filter((item) => item.programId !== programId),
    });
    await removeFromWatchlist({ data: programId });
    await get().reload();
  },
  setOrder: async (ids) => {
    const byId = new Map(get().programs.map((program) => [program.id, program]));
    set({
      programs: ids
        .map((id) => byId.get(id))
        .filter((program): program is Program => Boolean(program)),
    });
    await reorderWatchlist({ data: ids });
  },
}));
