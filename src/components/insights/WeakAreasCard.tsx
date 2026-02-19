import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PatternInsight } from "@/lib/weakAreas";
import {
  ChevronRight,
  Minus,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";

function levelStyles(level: PatternInsight["level"]) {
  if (level === "strong") return "bg-success/10 text-success border-success/20";
  if (level === "medium") return "bg-warning/10 text-warning border-warning/20";
  return "bg-destructive/10 text-destructive border-destructive/20";
}

function TrendIcon({
  dir,
}: {
  dir: "up" | "down" | "flat";
}) {
  if (dir === "up") return <TrendingUp className="w-3.5 h-3.5 text-success" />;
  if (dir === "down") return <TrendingDown className="w-3.5 h-3.5 text-destructive" />;
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
}

export default function WeakAreasCard({
  insights,
  startHref,
  nextProblems,
  trend,
}: {
  insights: PatternInsight[];
  startHref: string | null;
  nextProblems: { slug: string; title: string }[];
  trend?: { dir: "up" | "down" | "flat"; label: string };
}) {
  const weakest = insights?.[0];

  return (
    <div className="glass-card p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Weak Areas
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Based on your roadmap completion. Focus here for fastest gains.
          </p>
        </div>

        {startHref ? (
          <Button asChild size="sm" className="gradient-primary text-white">
            <Link to={startHref}>
              Start Fixing <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled>
            Start Fixing
          </Button>
        )}
      </div>

      {/* Content */}
      {weakest ? (
        <div className="mt-5 space-y-4">
          {/* Pattern row */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-medium">{weakest.title}</div>

              {trend && (
                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <TrendIcon dir={trend.dir} />
                  <span>{trend.label}</span>
                </div>
              )}
            </div>

            <span
              className={cn(
                "text-xs px-2 py-1 rounded-full border whitespace-nowrap",
                levelStyles(weakest.level)
              )}
            >
              {weakest.pct}% • {weakest.solved}/{weakest.total}
            </span>
          </div>

          {/* Other weak patterns */}
          <div className="flex flex-wrap gap-2">
            {insights.slice(0, 3).map((p) => (
              <Badge key={p.id} variant="secondary" className="text-xs">
                {p.title}: {p.pct}%
              </Badge>
            ))}
          </div>

          {/* Next problems */}
          {nextProblems?.length > 0 && (
            <div className="pt-2">
              <div className="text-xs text-muted-foreground mb-2">
                Next problems to fix this pattern
              </div>
              <div className="flex flex-wrap gap-2">
                {nextProblems.map((p) => (
                  <Link
                    key={p.slug}
                    to={`/problems/${p.slug}`}
                    className="px-3 py-1 rounded-full text-xs border border-border hover:bg-muted/50 transition-colors"
                  >
                    {p.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 text-sm text-muted-foreground">
          Start solving problems to unlock insights.
        </div>
      )}
    </div>
  );
}
