import { getSolvedSet } from "@/lib/progress";
import { useEffect, useMemo, useState } from "react";

export function useProgress() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const onChange = () => setVersion((v) => v + 1);
    window.addEventListener("dsa-progress-changed", onChange);
    return () => window.removeEventListener("dsa-progress-changed", onChange);
  }, []);

  const solved = useMemo(() => getSolvedSet(), [version]);

  return { solved };
}
