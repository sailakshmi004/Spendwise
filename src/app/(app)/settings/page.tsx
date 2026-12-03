import type { Metadata } from "next";

import { ConnectedAccounts } from "@/components/settings/connected-accounts";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { env } from "@/lib/env";
import { accountLinkErrorMessage } from "@/lib/auth-messages";
import { getConnectedAccounts } from "@/lib/queries/accounts";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Settings · SpendWise",
};

export const instant = false;

type SearchParams = Promise<{ error?: string | string[] }>;

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  const accounts = await getConnectedAccounts(user.id);
  const params = await searchParams;
  const errorCode = Array.isArray(params.error) ? params.error[0] : params.error;
  const error = accountLinkErrorMessage(errorCode);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage how you sign in to SpendWise."
      />

      <div className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <section className="rounded-xl border bg-background p-4">
          <h2 className="text-sm font-semibold">Connected accounts</h2>
          <p className="text-xs text-muted-foreground">Signed in as {user.email}</p>

          <div className="mt-2">
            <ConnectedAccounts accounts={accounts} email={user.email} />
          </div>

          {!env.googleEnabled ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Google sign-in is not configured on this server.
            </p>
          ) : null}
        </section>

        <p className="text-xs text-muted-foreground">
          You always need at least one sign-in method. Google can be disconnected
          only while another method remains connected.
        </p>
      </div>
    </>
  );
}
