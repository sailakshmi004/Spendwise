import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";
import { env } from "./env";

/**
 * One PrismaClient per process.
 *
 * In development Next.js reloads modules on every edit. Caching the client on
 * globalThis prevents a new connection pool from being created on each reload.
 */

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: env.databaseUrl,
    // Prisma 7's pg adapter assumes the database session timezone is UTC: it
    // rewrites every timestamptz offset to +00:00 without converting. Without
    // this, timestamps are stored and read shifted by the server's offset
    // (5h30m on an Asia/Kolkata machine). Do not remove.
    options: "-c timezone=UTC",
  });

  return new PrismaClient({
    adapter,
    // Never log query parameters: they contain financial data.
    log: ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!env.isProduction) {
  globalForPrisma.prisma = prisma;
}
