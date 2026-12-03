import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canUnlinkAccount } from "./account-linking";

describe("canUnlinkAccount", () => {
  it("allows removing one of several sign-in methods", () => {
    assert.deepEqual(canUnlinkAccount(["cred-1", "google-1"], "google-1"), {
      allowed: true,
    });
  });

  it("refuses to remove the last sign-in method", () => {
    const result = canUnlinkAccount(["google-1"], "google-1");

    assert.equal(result.allowed, false);
    if (!result.allowed) {
      assert.match(result.reason, /at least one/);
    }
  });

  it("refuses an account the user does not own", () => {
    const result = canUnlinkAccount(["cred-1", "google-1"], "someone-else");

    assert.equal(result.allowed, false);
    if (!result.allowed) {
      assert.match(result.reason, /not found/i);
    }
  });
});
