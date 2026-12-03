"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { revokeOtherSessionsAction } from "@/lib/actions/account-security";

export function SignOutOtherSessions() {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");

  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => {
            setStatus("idle");
            startTransition(async () => {
              const result = await revokeOtherSessionsAction();
              setStatus(result.ok ? "done" : "error");
            });
          }}
        >
          {isPending ? "Signing out…" : "Sign out other sessions"}
        </Button>
      </div>

      {status === "done" ? (
        <p className="text-xs text-muted-foreground" role="status">
          Other sessions were signed out. This browser stays signed in.
        </p>
      ) : null}

      {status === "error" ? (
        <p className="text-xs text-destructive" role="alert">
          Could not sign out other sessions. Please try again.
        </p>
      ) : null}
    </div>
  );
}
