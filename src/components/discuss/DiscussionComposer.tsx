// src/components/discuss/DiscussionComposer.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, PencilLine, SendHorizonal } from "lucide-react";
import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { DiscussionTag } from "./types";

const TAGS: Array<{ value: DiscussionTag; label: string }> = [
  { value: "approach", label: "Approach" },
  { value: "optimization", label: "Optimization" },
  { value: "question", label: "Question" },
  { value: "bug", label: "Bug" },
];

export default function DiscussionComposer({
  onPost,
}: {
  onPost: (data: { title: string; content: string; tag: DiscussionTag }) => void;
}) {
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState<DiscussionTag>("approach");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [posting, setPosting] = useState(false);

  const titleOk = title.trim().length >= 6;
  const contentOk = content.trim().length >= 10;

  const canPost = useMemo(() => titleOk && contentOk && !posting, [titleOk, contentOk, posting]);

  const doPost = async () => {
    if (!canPost) {
      toast({
        title: "Add more details",
        description: "Title (min 6 chars) and content (min 10 chars) are required.",
        variant: "destructive",
      });
      return;
    }

    setPosting(true);
    try {
      // mock small delay for UX
      await new Promise((r) => setTimeout(r, 250));

      onPost({ title: title.trim(), content: content.trim(), tag });

      setTitle("");
      setContent("");
      setTag("approach");
      setMode("write");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[11px]">
            Start a thread
          </Badge>
          <Badge
            variant="secondary"
            className={cn("text-[11px]", titleOk ? "text-success" : "")}
          >
            title {title.trim().length}/6
          </Badge>
          <Badge
            variant="secondary"
            className={cn("text-[11px]", contentOk ? "text-success" : "")}
          >
            content {content.trim().length}/10
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === "write" ? "default" : "outline"}
            className={cn("h-8 gap-2", mode === "write" ? "gradient-primary text-white" : "")}
            onClick={() => setMode("write")}
          >
            <PencilLine className="w-4 h-4" />
            Write
          </Button>

          <Button
            type="button"
            size="sm"
            variant={mode === "preview" ? "default" : "outline"}
            className={cn("h-8 gap-2", mode === "preview" ? "gradient-primary text-white" : "")}
            onClick={() => setMode("preview")}
          >
            <Eye className="w-4 h-4" />
            Preview
          </Button>
        </div>
      </div>

      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title (e.g., 'O(n) two pointers approach explanation')"
      />

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Select value={tag} onValueChange={(v) => setTag(v as DiscussionTag)}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TAGS.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="text-xs text-muted-foreground">
          Tip: You can use Markdown (lists, code blocks, links).
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {mode === "write" ? (
          <motion.div
            key="write"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
          >
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your approach, doubt, edge cases, complexity, etc…"
              className="min-h-[120px]"
            />
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl border border-border bg-muted/10 p-3"
          >
            {content.trim() ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Nothing to preview yet.</div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setTitle("");
            setContent("");
            setTag("approach");
            setMode("write");
          }}
          disabled={posting}
        >
          Clear
        </Button>

        <Button
          type="button"
          className="gradient-primary text-white gap-2"
          onClick={() => void doPost()}
          disabled={!canPost}
        >
          {posting ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <SendHorizonal className="w-4 h-4" />
          )}
          Post
        </Button>
      </div>
    </div>
  );
}
