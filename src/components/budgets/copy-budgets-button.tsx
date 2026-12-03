"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { copyBudgetsFromPreviousMonthAction } from "@/lib/actions/budgets";

export function CopyBudgetsButton({
  month,
  sourceLabel,
}: {
  month: string;
  sourceLabel: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await copyBudgetsFromPreviousMonthAction(month);

          if (!result.ok) {
            toast.error(result.error);
            return;
          }

          toast.success(
            `Copied ${result.copied} budget${result.copied === 1 ? "" : "s"} from ${sourceLabel}.`,
          );
          router.refresh();
        });
      }}
    >
      <Copy className="size-4" aria-hidden="true" />
      {isPending ? "Copying…" : "Copy last month's budgets"}
    </Button>
  );
}
