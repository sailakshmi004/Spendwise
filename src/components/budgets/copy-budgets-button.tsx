"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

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
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => {
          setMessage(null);
          startTransition(async () => {
            const result = await copyBudgetsFromPreviousMonthAction(month);

            if (!result.ok) {
              setMessage({ kind: "error", text: result.error });
              return;
            }

            setMessage({
              kind: "ok",
              text: `Copied ${result.copied} budget${result.copied === 1 ? "" : "s"} from ${sourceLabel}.`,
            });
            router.refresh();
          });
        }}
      >
        <Copy className="size-4" aria-hidden="true" />
        {isPending ? "Copying…" : "Copy last month's budgets"}
      </Button>

      {message ? (
        <span
          className={
            message.kind === "ok"
              ? "text-xs text-muted-foreground"
              : "text-xs text-destructive"
          }
          role={message.kind === "error" ? "alert" : "status"}
        >
          {message.text}
        </span>
      ) : null}
    </div>
  );
}
