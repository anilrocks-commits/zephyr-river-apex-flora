import type { Program } from "@/data/types";
import { useMyList } from "@/lib/my-list";

export function useWatchlist(): Program[] {
  return useMyList((s) => s.programs);
}

export function useRawProgram(id: string): Program | undefined {
  return useMyList((s) => s.programs.find((program) => program.id === id));
}

export function useProgram(id: string): Program | undefined {
  return useRawProgram(id);
}
