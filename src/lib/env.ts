/**
 * Server-only environment access.
 *
 * Importing this file from a Client Component would leak configuration into the
 * browser bundle. Only import it from server code (lib/prisma.ts, lib/auth.ts,
 * server actions, route handlers).
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const databaseUrl = requireEnv("DATABASE_URL");

if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
  throw new Error("DATABASE_URL must be a postgresql:// connection string");
}

const authSecret = requireEnv("BETTER_AUTH_SECRET");

if (authSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
}

const appUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3001";

try {
  new URL(appUrl);
} catch {
  throw new Error("BETTER_AUTH_URL must be an absolute URL");
}

export const env = {
  databaseUrl,
  authSecret,
  appUrl,
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
} as const;
