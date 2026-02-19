import { motion } from "framer-motion";

type Props = {
  freq?: Record<string, number>;
};

export default function FrequencyMap({ freq }: Props) {
  if (!freq || Object.keys(freq).length === 0) return null;

  const entries = Object.entries(freq).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <div className="text-xs font-medium mb-2 text-muted-foreground">
        Frequency Map
      </div>

      <div className="flex flex-wrap gap-2">
        {entries.map(([ch, count]) => (
          <motion.div
            key={ch}
            layout
            className={`px-2 py-1 rounded-md border text-xs font-mono ${
              count > 1
                ? "bg-red-500/15 border-red-500/40 text-red-600"
                : "bg-green-500/15 border-green-500/40 text-green-600"
            }`}
          >
            {ch}: {count}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
