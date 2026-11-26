import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Prisma } from "@/generated/prisma/client";
import { savingsProgress, summarizeSavings } from "./savings-goal";

const decimal = (value: string) => new Prisma.Decimal(value);

describe("savingsProgress", () => {
  it("computes progress for a goal in progress", () => {
    const result = savingsProgress(decimal("50000"), decimal("10000"));

    assert.equal(result.percentage, 20);
    assert.equal(result.remaining.toFixed(2), "40000.00");
    assert.equal(result.overBy.toFixed(2), "0.00");
    assert.equal(result.completed, false);
  });

  it("marks a goal complete when saved equals the target", () => {
    const result = savingsProgress(decimal("50000"), decimal("50000"));

    assert.equal(result.percentage, 100);
    assert.equal(result.remaining.toFixed(2), "0.00");
    assert.equal(result.overBy.toFixed(2), "0.00");
    assert.equal(result.completed, true);
  });

  it("allows over-saving and reports the extra", () => {
    const result = savingsProgress(decimal("50000"), decimal("60000"));

    assert.equal(result.percentage, 120);
    assert.equal(result.remaining.toFixed(2), "0.00");
    assert.equal(result.overBy.toFixed(2), "10000.00");
    assert.equal(result.completed, true);
  });

  it("treats a goal with nothing saved as zero progress", () => {
    const result = savingsProgress(decimal("50000"), decimal("0"));

    assert.equal(result.percentage, 0);
    assert.equal(result.remaining.toFixed(2), "50000.00");
    assert.equal(result.completed, false);
  });
});

describe("summarizeSavings", () => {
  it("returns zeros for an empty list", () => {
    assert.deepEqual(summarizeSavings([]), {
      saved: "0.00",
      target: "0.00",
      remaining: "0.00",
    });
  });

  it("sums saved, target and remaining", () => {
    const totals = summarizeSavings([
      { savedAmount: "10000", targetAmount: "50000", remaining: "40000" },
      { savedAmount: "60000", targetAmount: "50000", remaining: "0" },
    ]);

    assert.equal(totals.saved, "70000.00");
    assert.equal(totals.target, "100000.00");
    assert.equal(totals.remaining, "40000.00");
  });
});
