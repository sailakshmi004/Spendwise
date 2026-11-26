import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "./auth";

/**
 * Reads the session from the request cookie and validates it against the
 * database. `cache` deduplicates the call within a single request, so a layout
 * and a page can both ask for the user without two queries.
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/**
 * Server-side authorization gate.
 *
 * The returned user is the only trustworthy user id. Never accept a userId from
 * the client (form field, URL segment, or request body) for authorization.
 */
export async function requireUser() {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  return session.user;
}
