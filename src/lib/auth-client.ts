import { createAuthClient } from "better-auth/react";

/**
 * Browser-side Better Auth client.
 *
 * Only used for the social sign-in redirect: the provider hands us a URL and
 * the browser navigates to Google, so the OAuth state cookie is set by the
 * normal /api/auth route handler.
 */
export const authClient = createAuthClient();
