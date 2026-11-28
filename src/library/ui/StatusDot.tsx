import type { ListStatus } from "@/domain/status";
import { cn } from "@/lib/cn";

export function statusColor(status: ListStatus): string {
  return `var(--color-status-${status})`;
}

export function StatusDot({ status, className }: { status: ListStatus; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: statusColor(status) }}
    />
  );
}
