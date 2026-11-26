import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { categoryFormSchema } from "./category";

const validInput = {
  name: "Pets",
  type: "EXPENSE" as const,
  color: "#16a34a",
};

describe("categoryFormSchema", () => {
  it("accepts a valid category", () => {
    assert.equal(categoryFormSchema.safeParse(validInput).success, true);
  });

  it("accepts a missing or empty colour", () => {
    assert.equal(
      categoryFormSchema.safeParse({ ...validInput, color: "" }).success,
      true,
    );
    assert.equal(
      categoryFormSchema.safeParse({ ...validInput, color: undefined }).success,
      true,
    );
  });

  it("trims the name", () => {
    const result = categoryFormSchema.safeParse({ ...validInput, name: "  Pets  " });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.name, "Pets");
    }
  });

  it("rejects a too-short name", () => {
    assert.equal(
      categoryFormSchema.safeParse({ ...validInput, name: "P" }).success,
      false,
    );
  });

  it("rejects an unknown type", () => {
    assert.equal(
      categoryFormSchema.safeParse({ ...validInput, type: "TRANSFER" }).success,
      false,
    );
  });

  it("rejects an invalid colour", () => {
    for (const color of ["green", "#12345", "#gggggg"]) {
      assert.equal(
        categoryFormSchema.safeParse({ ...validInput, color }).success,
        false,
        `expected rejection: ${color}`,
      );
    }
  });
});
