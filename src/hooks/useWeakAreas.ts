import { useProgress } from "@/hooks/useProgress";
import { computeWeakAreas } from "@/lib/weakAreas";
import { useMemo } from "react";

export function useWeakAreas() {
  const { solved } = useProgress();

  return useMemo(() => computeWeakAreas(solved), [solved]);
}
