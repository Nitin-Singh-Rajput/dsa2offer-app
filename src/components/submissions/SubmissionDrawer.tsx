// src/components/submissions/SubmissionDrawer.tsx (enhanced – copy button + error block)
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { Submission } from "@/mock/types";
import { Copy } from "lucide-react";
import { formatFullTime } from "./submissionUtils";

type Props = {
  submission: Submission | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function SubmissionDrawer({ submission, open, onOpenChange }: Props) {
  const copyCode = async () => {
    if (!submission) return;
    try {
      await navigator.clipboard.writeText(submission.code);
    } catch {}
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88vh]">
        <DrawerHeader>
          <DrawerTitle>Submission</DrawerTitle>

          {submission && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge>{submission.status}</Badge>
              <span className="text-xs text-muted-foreground">
                {submission.language}
              </span>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs text-muted-foreground">
                {formatFullTime(submission.submittedAt)}
              </span>
            </div>
          )}
        </DrawerHeader>

        <Separator />

        <ScrollArea className="px-4 py-4">
          {!submission ? (
            <div className="text-sm text-muted-foreground">Submission not found.</div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="text-xs text-muted-foreground">Problem</div>
                <div className="text-sm font-medium">{submission.problemTitle}</div>
              </div>

              {submission.status !== "Accepted" && (
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="text-xs text-muted-foreground mb-1">Result</div>
                  <div className="text-sm font-medium">{submission.status}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Review logic or edge cases.
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">Code</div>
                <Button variant="ghost" size="sm" onClick={copyCode}>
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
              </div>

              <pre className="rounded-lg bg-muted/30 p-3 overflow-x-auto text-xs leading-relaxed">
                <code>{submission.code}</code>
              </pre>
            </div>
          )}
        </ScrollArea>

        <DrawerFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
