"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { revokeOtherSessionsAction } from "@/lib/actions/account-security";

export function SignOutOtherSessions() {
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => {
            setFailed(false);
            startTransition(async () => {
              const result = await revokeOtherSessionsAction();

              if (result.ok) {
                toast.success("Other sessions signed out. This browser stays signed in.");
                return;
              }

              setFailed(true);
              toast.error("Could not sign out other sessions. Please try again.");
            });
          }}
        >
          {isPending ? "Signing out…" : "Sign out other sessions"}
        </Button>
      </div>

      {failed ? (
        <p className="text-xs text-destructive" role="alert">
          Could not sign out other sessions. Please try again.
        </p>
      ) : null}
    </div>
  );
}
