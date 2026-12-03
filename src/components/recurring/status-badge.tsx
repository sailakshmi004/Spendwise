import { Badge } from "@/components/ui/badge";
import type { RecurringStatus } from "@/lib/recurring";

const LABELS: Record<RecurringStatus, string> = {
  overdue: "Overdue",
  dueToday: "Due today",
  dueSoon: "Due soon",
  upcoming: "Upcoming",
  paused: "Paused",
};

const VARIANTS: Record<
  RecurringStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  overdue: "destructive",
  dueToday: "default",
  dueSoon: "secondary",
  upcoming: "outline",
  paused: "outline",
};

export function RecurringStatusBadge({ status }: { status: RecurringStatus }) {
  return <Badge variant={VARIANTS[status]}>{LABELS[status]}</Badge>;
}

export { LABELS as RECURRING_STATUS_LABELS };
