import { LogOut } from "lucide-react";

import { Brand } from "@/components/layout/brand";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLinks } from "@/components/layout/nav-links";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/session";

// The authenticated shell reads the session on every request, so it opts out of
// instant navigation. Pages below it must also export `instant = false`.
export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-svh bg-muted/30 lg:grid lg:grid-cols-[15rem_1fr]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>

      <aside className="hidden border-r bg-background lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
        <div className="flex h-14 shrink-0 items-center border-b px-4">
          <Brand />
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <NavLinks />
        </div>

        <div className="shrink-0 border-t p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p
              className="truncate px-1 text-xs text-muted-foreground"
              title={user.email}
            >
              {user.email}
            </p>
            <ThemeToggle />
          </div>
          <form action={signOutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background px-3 lg:hidden">
          <MobileNav />
          <Brand className="ml-1" />
          <ThemeToggle className="ml-auto" />
          <form action={signOutAction}>
            <Button type="submit" variant="ghost" size="icon" aria-label="Sign out">
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
