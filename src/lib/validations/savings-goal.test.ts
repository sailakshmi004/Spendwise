import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { savingsGoalFormSchema } from "./savings-goal";

const validInput = {
  name: "Emergency fund",
  targetAmount: "50000",
  savedAmount: "0",
  targetDate: "2027-03-01",
};

describe("savingsGoalFormSchema", () => {
  it("accepts a goal that starts with nothing saved", () => {
    assert.equal(savingsGoalFormSchema.safeParse(validInput).success, true);
  });

  it("accepts a saved amount above the target", () => {
    assert.equal(
      savingsGoalFormSchema.safeParse({ ...validInput, savedAmount: "60000" }).success,
      true,
    );
  });

  it("rejects a target of zero", () => {
    assert.equal(
      savingsGoalFormSchema.safeParse({ ...validInput, targetAmount: "0" }).success,
      false,
    );
  });

  it("rejects a negative saved amount", () => {
    assert.equal(
      savingsGoalFormSchema.safeParse({ ...validInput, savedAmount: "-10" }).success,
      false,
    );
  });

  it("rejects a too-short name", () => {
    assert.equal(
      savingsGoalFormSchema.safeParse({ ...validInput, name: " " }).success,
      false,
    );
  });

  it("rejects an impossible target date", () => {
    assert.equal(
      savingsGoalFormSchema.safeParse({ ...validInput, targetDate: "2027-02-30" }).success,
      false,
    );
  });
});
