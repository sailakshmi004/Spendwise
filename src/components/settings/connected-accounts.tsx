import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { GoogleConnectButton } from "@/components/settings/google-connect-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { unlinkAccountAction } from "@/lib/actions/accounts";
import type { ConnectedAccount } from "@/lib/queries/accounts";

function Row({
  title,
  subtitle,
  connected,
  children,
}: {
  title: string;
  subtitle: string;
  connected: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={connected ? "secondary" : "outline"}>
          {connected ? "Connected" : "Not connected"}
        </Badge>
        {children}
      </div>
    </div>
  );
}

export function ConnectedAccounts({
  accounts,
  email,
}: {
  accounts: ConnectedAccount[];
  email: string;
}) {
  const password = accounts.find((account) => account.providerId === "credential");
  const google = accounts.find((account) => account.providerId === "google");
  const isOnlyMethod = accounts.length <= 1;

  return (
    <div className="divide-y">
      <Row
        title="Email and password"
        subtitle={password ? email : "No password set"}
        connected={Boolean(password)}
      />

      <Row
        title="Google"
        subtitle={
          google
            ? "Sign in with your Google account"
            : "Connect Google to sign in with one click"
        }
        connected={Boolean(google)}
      >
        {google ? (
          isOnlyMethod ? (
            <Button
              variant="outline"
              size="sm"
              disabled
              title="Keep at least one sign-in method connected"
            >
              Disconnect
            </Button>
          ) : (
            <ConfirmDialog
              trigger={
                <Button variant="outline" size="sm">
                  Disconnect
                </Button>
              }
              title="Disconnect Google?"
              description="You will no longer be able to sign in with Google. Your password sign-in stays available."
              confirmLabel="Disconnect"
              successMessage="Google disconnected"
              action={unlinkAccountAction}
              fields={{ accountId: google.id }}
            />
          )
        ) : (
          <GoogleConnectButton />
        )}
      </Row>
    </div>
  );
}
