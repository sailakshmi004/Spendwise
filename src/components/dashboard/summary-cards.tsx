import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";

export type SummaryItem = {
  label: string;
  value: string;
  hint?: string;
  className?: string;
};

export function SummaryCards({ items }: { items: SummaryItem[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
          <p
            className={cn(
              "mt-1 text-lg font-semibold tabular-nums",
              item.className,
            )}
          >
            {formatINR(item.value)}
          </p>
          {item.hint ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{item.hint}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
