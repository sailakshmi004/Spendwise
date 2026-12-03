import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { googleSignInErrorMessage } from "./auth-messages";

describe("googleSignInErrorMessage", () => {
  it("returns null without a code", () => {
    assert.equal(googleSignInErrorMessage(undefined), null);
    assert.equal(googleSignInErrorMessage(null), null);
    assert.equal(googleSignInErrorMessage(""), null);
  });

  it("explains blocked account linking", () => {
    assert.match(
      String(googleSignInErrorMessage("account_not_linked")),
      /password account/,
    );
  });

  it("explains a cancelled flow", () => {
    assert.match(String(googleSignInErrorMessage("access_denied")), /cancelled/);
  });

  it("explains an expired state", () => {
    assert.match(String(googleSignInErrorMessage("state_mismatch")), /expired/);
  });

  it("falls back to a generic message", () => {
    assert.match(String(googleSignInErrorMessage("something_else")), /failed/);
  });
});
