"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Starts the "connect Google to my existing account" flow. Better Auth returns
 * to /settings with ?error=... if the Google account is already linked to a
 * different user.
 */
export function GoogleConnectButton() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const { error: linkError } = await authClient.linkSocial({
              provider: "google",
              callbackURL: "/settings",
              errorCallbackURL: "/settings",
            });

            if (linkError) {
              setError("Could not start Google connection.");
            }
          });
        }}
      >
        {isPending ? "Connecting…" : "Connect Google"}
      </Button>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
