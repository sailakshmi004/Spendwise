import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { transactionFormSchema } from "./transaction";

const validInput = {
  type: "EXPENSE" as const,
  amount: "1250.50",
  categoryId: "cat_123",
  date: "2026-11-26",
  description: "Groceries",
};

describe("transactionFormSchema", () => {
  it("accepts a valid expense", () => {
    const result = transactionFormSchema.safeParse(validInput);
    assert.equal(result.success, true);
  });

  it("accepts a missing description", () => {
    const withoutDescription = {
      type: "EXPENSE" as const,
      amount: "1250.50",
      categoryId: "cat_123",
      date: "2026-11-26",
    };

    assert.equal(transactionFormSchema.safeParse(withoutDescription).success, true);
  });

  it("rejects an unknown type", () => {
    const result = transactionFormSchema.safeParse({ ...validInput, type: "TRANSFER" });
    assert.equal(result.success, false);
  });

  it("rejects a zero amount", () => {
    const result = transactionFormSchema.safeParse({ ...validInput, amount: "0" });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(String(result.error.issues[0].message), /greater than zero/);
    }
  });

  it("rejects a missing category", () => {
    const result = transactionFormSchema.safeParse({ ...validInput, categoryId: "  " });
    assert.equal(result.success, false);
  });

  it("rejects an impossible date", () => {
    const result = transactionFormSchema.safeParse({ ...validInput, date: "2026-02-31" });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.match(String(result.error.issues[0].message), /Invalid calendar date/);
    }
  });

  it("rejects a description longer than 200 characters", () => {
    const result = transactionFormSchema.safeParse({
      ...validInput,
      description: "a".repeat(201),
    });
    assert.equal(result.success, false);
  });
});
