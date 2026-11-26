import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

/**
 * Better Auth's HTTP endpoints (/api/auth/*).
 *
 * We call auth.api.* directly from Server Actions, but this handler is still
 * required: it serves session refresh, CSRF-protected auth requests, and any
 * future client-side auth call.
 */
export const { GET, POST } = toNextJsHandler(auth);
