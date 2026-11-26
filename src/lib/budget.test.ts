import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Prisma } from "@/generated/prisma/client";
import { budgetProgress } from "./budget";

const decimal = (value: string) => new Prisma.Decimal(value);

describe("budgetProgress", () => {
  it("computes remaining and usage when under budget", () => {
    const result = budgetProgress(decimal("5000"), decimal("2000"));

    assert.equal(result.remaining.toFixed(2), "3000.00");
    assert.equal(result.percentage, 40);
    assert.equal(result.over, false);
    assert.equal(result.overBy.toFixed(2), "0.00");
  });

  it("flags an exceeded budget and reports how much over", () => {
    const result = budgetProgress(decimal("1000"), decimal("1500"));

    assert.equal(result.remaining.toFixed(2), "-500.00");
    assert.equal(result.percentage, 150);
    assert.equal(result.over, true);
    assert.equal(result.overBy.toFixed(2), "500.00");
  });

  it("treats spending exactly equal to the budget as not over", () => {
    const result = budgetProgress(decimal("2000"), decimal("2000"));

    assert.equal(result.remaining.toFixed(2), "0.00");
    assert.equal(result.percentage, 100);
    assert.equal(result.over, false);
  });

  it("keeps decimal precision", () => {
    const result = budgetProgress(decimal("1000.50"), decimal("333.33"));

    assert.equal(result.remaining.toFixed(2), "667.17");
    assert.equal(result.percentage, 33.3);
  });
});
