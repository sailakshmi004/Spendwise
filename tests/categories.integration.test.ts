import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import { getCategoriesWithUsage } from "../src/lib/queries/categories";

/**
 * Integration tests for category usage counts and the database guards that stop
 * a used category from being deleted. Run with `npm run test:db`.
 */

const USER_A = "itest-cat-user-a";
const USER_B = "itest-cat-user-b";
const CAT_TRANSACTION = "itest-cat-transaction";
const CAT_BUDGET = "itest-cat-budget";
const CAT_RECURRING = "itest-cat-recurring";
const CAT_UNUSED = "itest-cat-unused";
const CAT_USER_B = "itest-cat-user-b-cat";

const decimal = (value: string) => new Prisma.Decimal(value);
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

async function cleanup() {
  await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
}

before(async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to run database tests");
  }

  await cleanup();

  await prisma.user.createMany({
    data: [
      { id: USER_A, name: "Category A", email: "itest.cat.a@spendwise.test" },
      { id: USER_B, name: "Category B", email: "itest.cat.b@spendwise.test" },
    ],
  });

  await prisma.category.createMany({
    data: [
      { id: CAT_TRANSACTION, userId: USER_A, name: "Used by transaction", type: "EXPENSE" },
      { id: CAT_BUDGET, userId: USER_A, name: "Used by budget", type: "EXPENSE" },
      { id: CAT_RECURRING, userId: USER_A, name: "Used by recurring", type: "EXPENSE" },
      { id: CAT_UNUSED, userId: USER_A, name: "Unused", type: "EXPENSE" },
      { id: CAT_USER_B, userId: USER_B, name: "Other user", type: "EXPENSE" },
    ],
  });

  await prisma.transaction.create({
    data: {
      userId: USER_A,
      categoryId: CAT_TRANSACTION,
      type: "EXPENSE",
      amount: decimal("100"),
      date: day("2026-11-01"),
    },
  });

  await prisma.budget.create({
    data: {
      userId: USER_A,
      categoryId: CAT_BUDGET,
      month: day("2026-11-01"),
      amount: decimal("5000"),
    },
  });

  await prisma.recurringPayment.create({
    data: {
      userId: USER_A,
      categoryId: CAT_RECURRING,
      name: "Bill",
      amount: decimal("300"),
      frequency: "MONTHLY",
      nextDueDate: day("2026-12-01"),
    },
  });

  // Another user's data must never leak into A's counts.
  await prisma.transaction.create({
    data: {
      userId: USER_B,
      categoryId: CAT_USER_B,
      type: "EXPENSE",
      amount: decimal("999"),
      date: day("2026-11-01"),
    },
  });
});

after(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("getCategoriesWithUsage", () => {
  it("counts transactions, budgets and recurring payments", async () => {
    const items = await getCategoriesWithUsage(USER_A);
    const byId = new Map(items.map((item) => [item.id, item]));

    assert.equal(byId.get(CAT_TRANSACTION)?.transactionCount, 1);
    assert.equal(byId.get(CAT_TRANSACTION)?.deletable, false);

    assert.equal(byId.get(CAT_BUDGET)?.budgetCount, 1);
    assert.equal(byId.get(CAT_BUDGET)?.deletable, false);

    assert.equal(byId.get(CAT_RECURRING)?.recurringCount, 1);
    assert.equal(byId.get(CAT_RECURRING)?.deletable, false);

    assert.equal(byId.get(CAT_UNUSED)?.deletable, true);
  });

  it("does not include another user's categories", async () => {
    const items = await getCategoriesWithUsage(USER_A);

    assert.equal(items.some((item) => item.id === CAT_USER_B), false);
  });
});

describe("database deletion guards", () => {
  it("refuses to delete a category referenced by a transaction", async () => {
    await assert.rejects(
      prisma.category.delete({ where: { id: CAT_TRANSACTION } }),
      (error: unknown) =>
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003",
    );
  });

  it("refuses to delete a category referenced by a budget", async () => {
    await assert.rejects(
      prisma.category.delete({ where: { id: CAT_BUDGET } }),
      (error: unknown) =>
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2003",
    );
  });

  it("deletes an unused category, and allows it after references are gone", async () => {
    await prisma.category.delete({ where: { id: CAT_UNUSED } });

    await prisma.transaction.deleteMany({ where: { categoryId: CAT_TRANSACTION } });
    await prisma.category.delete({ where: { id: CAT_TRANSACTION } });

    // Started with four categories for A; the unused one and the former
    // transaction category were deleted, leaving budget and recurring.
    const remaining = await prisma.category.count({ where: { userId: USER_A } });
    assert.equal(remaining, 2);
  });
});
