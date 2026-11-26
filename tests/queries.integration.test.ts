import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { Prisma } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import {
  getAllTimeBalance,
  getCategoryBreakdown,
  getMonthlyTrend,
} from "../src/lib/queries/dashboard";
import {
  getRecentTransactions,
  getTransactionSummary,
  getTransactions,
} from "../src/lib/queries/transactions";

/**
 * Integration tests for the read layer against the real PostgreSQL database.
 *
 * Run with `npm run test:db`. They create two dedicated users (and their data),
 * assert the exact query results, and delete both users afterwards. The default
 * `npm test` stays database-free.
 */

const USER_A = "itest-user-a";
const USER_B = "itest-user-b";
const CATEGORY_INCOME_A = "itest-cat-income-a";
const CATEGORY_GROCERIES_A = "itest-cat-groceries-a";
const CATEGORY_DINING_A = "itest-cat-dining-a";
const CATEGORY_INCOME_B = "itest-cat-income-b";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const decimal = (value: string) => new Prisma.Decimal(value);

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
      { id: USER_A, name: "Integration A", email: "itest.a@spendwise.test" },
      { id: USER_B, name: "Integration B", email: "itest.b@spendwise.test" },
    ],
  });

  await prisma.category.createMany({
    data: [
      { id: CATEGORY_INCOME_A, userId: USER_A, name: "Salary A", type: "INCOME" },
      {
        id: CATEGORY_GROCERIES_A,
        userId: USER_A,
        name: "Groceries A",
        type: "EXPENSE",
      },
      { id: CATEGORY_DINING_A, userId: USER_A, name: "Dining A", type: "EXPENSE" },
      { id: CATEGORY_INCOME_B, userId: USER_B, name: "Salary B", type: "INCOME" },
    ],
  });

  await prisma.transaction.createMany({
    data: [
      {
        userId: USER_A,
        categoryId: CATEGORY_DINING_A,
        type: "EXPENSE",
        amount: decimal("800"),
        date: day("2026-11-20"),
        description: "Dinner",
      },
      {
        userId: USER_A,
        categoryId: CATEGORY_GROCERIES_A,
        type: "EXPENSE",
        amount: decimal("1200"),
        date: day("2026-11-10"),
        description: "Weekly groceries",
      },
      {
        userId: USER_A,
        categoryId: CATEGORY_INCOME_A,
        type: "INCOME",
        amount: decimal("50000"),
        date: day("2026-11-01"),
        description: "November salary",
      },
      {
        userId: USER_A,
        categoryId: CATEGORY_GROCERIES_A,
        type: "EXPENSE",
        amount: decimal("3000"),
        date: day("2026-10-05"),
        description: "October groceries",
      },
      {
        userId: USER_A,
        categoryId: CATEGORY_DINING_A,
        type: "EXPENSE",
        amount: decimal("500"),
        date: day("2026-09-15"),
        description: "September dinner",
      },
      // Belongs to another user and must never appear in A's results.
      {
        userId: USER_B,
        categoryId: CATEGORY_INCOME_B,
        type: "INCOME",
        amount: decimal("999999"),
        date: day("2026-11-15"),
        description: "Other user income",
      },
    ],
  });
});

after(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("getTransactions", () => {
  it("returns only the user's transactions, newest first", async () => {
    const { items, total } = await getTransactions(USER_A, {});

    assert.equal(total, 5);
    assert.deepEqual(
      items.map((item) => item.date),
      ["2026-11-20", "2026-11-10", "2026-11-01", "2026-10-05", "2026-09-15"],
    );
    assert.ok(items.every((item) => item.amount !== "999999.00"));
  });

  it("filters by month using a half-open range", async () => {
    const { items, total } = await getTransactions(USER_A, { month: "2026-11" });

    assert.equal(total, 3);
    assert.deepEqual(
      items.map((item) => item.date),
      ["2026-11-20", "2026-11-10", "2026-11-01"],
    );
  });

  it("combines type and month filters", async () => {
    const { items } = await getTransactions(USER_A, {
      type: "EXPENSE",
      month: "2026-11",
    });

    assert.equal(items.length, 2);
    assert.ok(items.every((item) => item.type === "EXPENSE"));
  });

  it("searches descriptions and category names case-insensitively", async () => {
    const byDescription = await getTransactions(USER_A, { q: "groceries" });
    const byCategory = await getTransactions(USER_A, { q: "DINING" });

    assert.equal(byDescription.total, 2);
    assert.equal(byCategory.total, 2);
  });

  it("filters by category", async () => {
    const { total } = await getTransactions(USER_A, {
      categoryId: CATEGORY_DINING_A,
    });

    assert.equal(total, 2);
  });

  it("returns nothing for a month without data", async () => {
    const { items, total } = await getTransactions(USER_A, { month: "2026-08" });

    assert.equal(total, 0);
    assert.equal(items.length, 0);
  });
});

describe("getTransactionSummary", () => {
  it("sums a single month exactly", async () => {
    const summary = await getTransactionSummary(USER_A, { month: "2026-11" });

    assert.deepEqual(summary, {
      income: "50000.00",
      expense: "2000.00",
      net: "48000.00",
    });
  });

  it("sums all months", async () => {
    const summary = await getTransactionSummary(USER_A, {});

    assert.deepEqual(summary, {
      income: "50000.00",
      expense: "5500.00",
      net: "44500.00",
    });
  });
});

describe("getRecentTransactions", () => {
  it("limits the list and keeps ordering", async () => {
    const items = await getRecentTransactions(USER_A, 3);

    assert.equal(items.length, 3);
    assert.equal(items[0].date, "2026-11-20");
  });
});

describe("dashboard queries", () => {
  it("returns the all-time balance for one user", async () => {
    const balance = await getAllTimeBalance(USER_A);
    assert.equal(balance, "44500.00");
  });

  it("breaks down expenses by category with percentages", async () => {
    const slices = await getCategoryBreakdown(USER_A, "2026-11");

    assert.deepEqual(
      slices.map((slice) => ({
        name: slice.name,
        amount: slice.amount,
        percentage: slice.percentage,
      })),
      [
        { name: "Groceries A", amount: "1200.00", percentage: 60 },
        { name: "Dining A", amount: "800.00", percentage: 40 },
      ],
    );
  });

  it("builds a monthly trend oldest first", async () => {
    const trend = await getMonthlyTrend(USER_A, "2026-11", 3);

    assert.deepEqual(
      trend.map((point) => ({
        month: point.month,
        income: point.income,
        expense: point.expense,
      })),
      [
        { month: "2026-09", income: "0.00", expense: "500.00" },
        { month: "2026-10", income: "0.00", expense: "3000.00" },
        { month: "2026-11", income: "50000.00", expense: "2000.00" },
      ],
    );
  });
});
