// src/components/submissions/SubmissionStatusIcon.tsx
import type { Submission } from "@/mock/types";
import { AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";

export default function SubmissionStatusIcon({ status, className }: { status: Submission["status"]; className?: string }) {
  switch (status) {
    case "Accepted":
      return <CheckCircle2 className={className ?? "w-4 h-4 text-success"} />;
    case "Wrong Answer":
      return <XCircle className={className ?? "w-4 h-4 text-destructive"} />;
    case "Time Limit Exceeded":
      return <Clock className={className ?? "w-4 h-4 text-warning"} />;
    default:
      return <AlertCircle className={className ?? "w-4 h-4 text-destructive"} />;
  }
}
