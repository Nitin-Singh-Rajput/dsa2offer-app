// src/components/submissions/submissionUtils.ts
import type { Submission } from "@/mock/types";

export function formatRelativeTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";

  const now = Date.now();
  const diff = Math.max(0, now - t);

  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;

  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;

  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;

  return new Date(iso).toLocaleDateString();
}

export function formatFullTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export function getStatusIconName(status: Submission["status"]) {
  switch (status) {
    case "Accepted":
      return "accepted";
    case "Wrong Answer":
      return "wrong";
    case "Time Limit Exceeded":
      return "tle";
    default:
      return "error";
  }
}

export function getStatusTone(status: Submission["status"]) {
  switch (status) {
    case "Accepted":
      return "success";
    case "Wrong Answer":
      return "destructive";
    case "Time Limit Exceeded":
      return "warning";
    default:
      return "destructive";
  }
}

export function getStatusLabel(status: Submission["status"]) {
  return status;
}
