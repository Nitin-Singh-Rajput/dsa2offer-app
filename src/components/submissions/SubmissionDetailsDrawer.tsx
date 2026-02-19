// src/components/submissions/SubmissionDetailsDrawer.tsx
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
import { cn } from "@/lib/utils";
import type { Submission } from "@/mock/types";
import SubmissionCodeBlock from "./SubmissionCodeBlock";
import SubmissionStatusIcon from "./SubmissionStatusIcon";
import { formatFullTime, formatRelativeTime } from "./submissionUtils";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  submission: Submission | null;
};

function getStatusColor(status: Submission["status"]) {
  switch (status) {
    case "Accepted":
      return "text-success";
    case "Wrong Answer":
      return "text-destructive";
    case "Time Limit Exceeded":
      return "text-warning";
    default:
      return "text-destructive";
  }
}

export default function SubmissionDetailsDrawer({ open, onOpenChange, submission }: Props) {
  return (
    <Drawer
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
      }}
    >
      <DrawerContent className="max-h-[88vh]">
        <DrawerHeader>
          <DrawerTitle>Submission Details</DrawerTitle>

          {submission && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <SubmissionStatusIcon status={submission.status} className="w-4 h-4" />
              <span className={cn("text-sm font-medium", getStatusColor(submission.status))}>
                {submission.status}
              </span>
              <span className="text-xs text-muted-foreground">•</span>
              <Badge variant="secondary" className="text-[11px]">
                {submission.language}
              </Badge>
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
                <div className="text-sm font-semibold">{submission.problemTitle}</div>
                <div className="text-xs text-muted-foreground">{submission.problemId}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="text-xs text-muted-foreground">Runtime</div>
                  <div className="text-sm font-medium">{submission.runtime ?? "—"}</div>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="text-xs text-muted-foreground">Memory</div>
                  <div className="text-sm font-medium">{submission.memory ?? "—"}</div>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <div className="text-xs text-muted-foreground">Submitted</div>
                  <div className="text-sm font-medium">{formatRelativeTime(submission.submittedAt)}</div>
                </div>
              </div>

              <SubmissionCodeBlock code={submission.code} />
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
