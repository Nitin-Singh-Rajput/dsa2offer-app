// src/components/discuss/DiscussionThreadCard.tsx
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Copy,
  MessageSquare,
  Reply,
  ThumbsUp
} from "lucide-react";
import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { DiscussionReply, DiscussionThread } from "./types";

function formatRelative(ts: number): string {
  if (!Number.isFinite(ts)) return "—";
  const diff = Math.max(0, Date.now() - ts);

  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;

  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;

  return new Date(ts).toLocaleDateString();
}

function tagBadge(tag: DiscussionThread["tag"]) {
  const base = "capitalize text-[11px]";
  if (tag === "approach") return <Badge className={cn(base, "bg-primary/15 text-primary border border-primary/25")}>Approach</Badge>;
  if (tag === "optimization") return <Badge className={cn(base, "bg-emerald-500/15 text-emerald-600 border border-emerald-500/25")}>Optimization</Badge>;
  if (tag === "question") return <Badge className={cn(base, "bg-amber-500/15 text-amber-600 border border-amber-500/25")}>Question</Badge>;
  return <Badge className={cn(base, "bg-rose-500/15 text-rose-600 border border-rose-500/25")}>Bug</Badge>;
}

function ReplyRow({ r }: { r: DiscussionReply }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-medium">{r.author}</span>{" "}
          <span className="text-muted-foreground reminder">• {formatRelative(r.createdAt)}</span>
        </div>
      </div>

      <div className="mt-2 prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{r.content}</ReactMarkdown>
      </div>
    </div>
  );
}

export default function DiscussionThreadCard({
  thread,
  onUpvote,
  onReply,
}: {
  thread: DiscussionThread;
  onUpvote: () => void;
  onReply: (content: string) => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [openReplies, setOpenReplies] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [copyOk, setCopyOk] = useState(false);

  const replyCount = thread.replies?.length ?? 0;

  const canReply = useMemo(() => reply.trim().length >= 3, [reply]);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#discussion-${thread.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopyOk(true);
      window.setTimeout(() => setCopyOk(false), 1200);
      toast({ title: "Copied ✅", description: "Thread link copied." });
    } catch {
      toast({ title: "Copy failed", description: "Use Ctrl/Cmd+C", variant: "destructive" });
    }
  };

  return (
    <div id={`discussion-${thread.id}`} className="p-4">
      <div className="flex items-start gap-4">
        {/* Vote rail */}
        <div className="shrink-0 flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={onUpvote}
            title="Upvote"
          >
            <ThumbsUp className="w-4 h-4" />
          </Button>
          <div className="text-sm font-semibold">{thread.votes}</div>
        </div>

        {/* Main */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="font-semibold leading-tight truncate">{thread.title}</div>
                {tagBadge(thread.tag)}
              </div>

              <div className="mt-1 text-xs text-muted-foreground">
                by <span className="font-medium text-foreground">{thread.author}</span>{" "}
                <span className="opacity-70">•</span>{" "}
                <span title={new Date(thread.createdAt).toLocaleString()}>
                  {formatRelative(thread.createdAt)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button type="button" variant="outline" size="sm" className="h-8 gap-2" onClick={() => void copyLink()}>
                {copyOk ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span className="hidden sm:inline">{copyOk ? "Copied" : "Copy link"}</span>
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/10 p-3">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{thread.content}</ReactMarkdown>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-2"
                onClick={() => setOpenReplies((v) => !v)}
              >
                <MessageSquare className="w-4 h-4" />
                {replyCount} repl{replyCount === 1 ? "y" : "ies"}
                <ChevronDown className={cn("w-4 h-4 transition-transform", openReplies ? "rotate-180" : "")} />
              </Button>

              {user && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2"
                  onClick={() => {
                    setReplyOpen((v) => !v);
                    setOpenReplies(true);
                  }}
                >
                  <Reply className="w-4 h-4" />
                  Reply
                </Button>
              )}
            </div>

            <div className="text-xs text-muted-foreground">
              {replyCount > 0 ? "Helpful replies inside" : "Be the first to reply"}
            </div>
          </div>

          {/* Replies */}
          <AnimatePresence initial={false}>
            {openReplies && (
              <motion.div
                key="replies"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="pt-2 space-y-3">
                  {/* Reply box */}
                  {replyOpen && user && (
                    <div className="rounded-xl border border-border bg-background/40 p-3 space-y-2">
                      <div className="text-xs text-muted-foreground">
                        Replying as <span className="font-medium text-foreground">{user.username}</span>
                      </div>

                      <Textarea
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        placeholder="Write a reply… (Markdown supported)"
                        className="min-h-[80px]"
                      />

                      <div className="flex items-center justify-between gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8"
                          onClick={() => {
                            setReply("");
                            setReplyOpen(false);
                          }}
                        >
                          Cancel
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          className="h-8 gradient-primary text-white"
                          disabled={!canReply}
                          onClick={() => {
                            if (!canReply) return;
                            onReply(reply.trim());
                            toast({ title: "Replied ✅" });
                            setReply("");
                            setReplyOpen(false);
                          }}
                        >
                          Post reply
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Replies list */}
                  {replyCount === 0 ? (
                    <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
                      No replies yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {thread.replies.map((r) => (
                        <ReplyRow key={r.id} r={r} />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
