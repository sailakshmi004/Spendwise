import "dotenv/config";

import { DEFAULT_CATEGORIES } from "../src/lib/default-categories";
import { prisma } from "../src/lib/prisma";

/**
 * Backfills default categories for any user that has none.
 *
 * Registration (Phase 2) creates categories immediately, so on a fresh database
 * this is a no-op. It exists so a user created by other means (or a future data
 * import) still gets a usable starting set. Safe to run repeatedly.
 */
async function main() {
  const users = await prisma.user.findMany({
    where: { categories: { none: {} } },
    select: { id: true, email: true },
  });

  if (users.length === 0) {
    console.log("Seed skipped: every user already has categories.");
    return;
  }

  for (const user of users) {
    await prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((category) => ({ ...category, userId: user.id })),
      skipDuplicates: true,
    });
    console.log(`Seeded ${DEFAULT_CATEGORIES.length} categories for ${user.email}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
