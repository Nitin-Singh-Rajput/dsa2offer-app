import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Building2, ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";

export default function AskedInCompanies({
  companies,
  className,
  maxVisible = 8,
  title = "Asked in",
}: {
  companies?: string[];
  className?: string;
  maxVisible?: number;
  title?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  const list = useMemo(() => {
    const arr = Array.isArray(companies) ? companies : [];
    // unique + trim
    const uniq = Array.from(new Set(arr.map((c) => (c ?? "").trim()).filter(Boolean)));
    // sort alpha (stable UI)
    uniq.sort((a, b) => a.localeCompare(b));
    return uniq;
  }, [companies]);

  const shown = expanded ? list : list.slice(0, maxVisible);
  const hiddenCount = Math.max(0, list.length - shown.length);

  if (!list.length) return null;

  return (
    <div className={cn("rounded-xl border border-border bg-muted/20 p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <div className="font-semibold">{title}</div>
            <div className="text-xs text-muted-foreground">
              Companies where this pattern appears frequently.
            </div>
          </div>
        </div>

        {list.length > maxVisible && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0"
          >
            {expanded ? "Less" : "More"}
            <ChevronDown className={cn("w-4 h-4 ml-2 transition-transform", expanded && "rotate-180")} />
          </Button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {shown.map((c) => (
          <Badge key={c} variant="secondary" className="text-xs">
            {c}
          </Badge>
        ))}
        {hiddenCount > 0 && !expanded && (
          <Badge variant="secondary" className="text-xs text-muted-foreground">
            +{hiddenCount} more
          </Badge>
        )}
      </div>
    </div>
  );
}
