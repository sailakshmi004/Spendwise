import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { changePasswordSchema, setPasswordSchema } from "./password";

describe("setPasswordSchema", () => {
  it("accepts matching passwords", () => {
    assert.equal(
      setPasswordSchema.safeParse({
        newPassword: "longenough1",
        confirmPassword: "longenough1",
      }).success,
      true,
    );
  });

  it("rejects a short password", () => {
    assert.equal(
      setPasswordSchema.safeParse({
        newPassword: "short",
        confirmPassword: "short",
      }).success,
      false,
    );
  });

  it("rejects mismatched passwords", () => {
    assert.equal(
      setPasswordSchema.safeParse({
        newPassword: "longenough1",
        confirmPassword: "longenough2",
      }).success,
      false,
    );
  });
});

describe("changePasswordSchema", () => {
  const valid = {
    currentPassword: "oldpassword",
    newPassword: "longenough1",
    confirmPassword: "longenough1",
  };

  it("accepts a valid change", () => {
    assert.equal(changePasswordSchema.safeParse(valid).success, true);
  });

  it("requires the current password", () => {
    assert.equal(
      changePasswordSchema.safeParse({ ...valid, currentPassword: "" }).success,
      false,
    );
  });

  it("rejects mismatched new passwords", () => {
    assert.equal(
      changePasswordSchema.safeParse({
        ...valid,
        confirmPassword: "different1",
      }).success,
      false,
    );
  });
});
