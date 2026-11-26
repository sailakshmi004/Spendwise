import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { budgetFormSchema } from "./budget";

const validInput = {
  categoryId: "cat_groceries",
  month: "2026-11",
  amount: "2000",
};

describe("budgetFormSchema", () => {
  it("accepts a valid budget", () => {
    assert.equal(budgetFormSchema.safeParse(validInput).success, true);
  });

  it("accepts an amount with decimals", () => {
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, amount: "2500.75" }).success,
      true,
    );
  });

  it("rejects a missing category", () => {
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, categoryId: "  " }).success,
      false,
    );
  });

  it("rejects an impossible month", () => {
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, month: "2026-13" }).success,
      false,
    );
  });

  it("rejects a malformed month", () => {
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, month: "2026-11-01" }).success,
      false,
    );
  });

  it("rejects zero and negative amounts", () => {
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, amount: "0" }).success,
      false,
    );
    assert.equal(
      budgetFormSchema.safeParse({ ...validInput, amount: "-10" }).success,
      false,
    );
  });
});
