import { Wallet } from "lucide-react";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/session";

// This segment reads the session cookie at request time, so it is not part of
// the instant (static) navigation shell.
export const instant = false;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Wallet className="size-4" aria-hidden="true" />
        </span>
        SpendWise
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
