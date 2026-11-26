import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { recurringPaymentFormSchema } from "./recurring-payment";

const validInput = {
  name: "Electricity bill",
  amount: "1500",
  frequency: "MONTHLY" as const,
  nextDueDate: "2026-12-05",
  categoryId: "cat_utilities",
};

describe("recurringPaymentFormSchema", () => {
  it("accepts a valid payment", () => {
    assert.equal(recurringPaymentFormSchema.safeParse(validInput).success, true);
  });

  it("accepts an empty category", () => {
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, categoryId: "" }).success,
      true,
    );
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, categoryId: undefined })
        .success,
      true,
    );
  });

  it("rejects an unknown frequency", () => {
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, frequency: "DAILY" }).success,
      false,
    );
  });

  it("rejects a zero amount", () => {
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, amount: "0" }).success,
      false,
    );
  });

  it("rejects an impossible due date", () => {
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, nextDueDate: "2026-02-30" })
        .success,
      false,
    );
  });

  it("rejects a too-short name", () => {
    assert.equal(
      recurringPaymentFormSchema.safeParse({ ...validInput, name: " " }).success,
      false,
    );
  });
});
