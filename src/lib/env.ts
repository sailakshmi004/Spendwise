/**
 * Server-only environment access.
 *
 * Importing this file from a Client Component would leak configuration into the
 * browser bundle. Only import it from server code (lib/prisma.ts, auth config,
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

export const env = {
  databaseUrl,
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
} as const;
