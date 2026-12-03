import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { accountLinkErrorMessage, googleSignInErrorMessage } from "./auth-messages";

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

describe("accountLinkErrorMessage", () => {
  it("returns null without a code", () => {
    assert.equal(accountLinkErrorMessage(undefined), null);
  });

  it("explains an account already linked elsewhere", () => {
    assert.match(
      String(accountLinkErrorMessage("account_already_linked_to_different_user")),
      /different SpendWise user/,
    );
  });

  it("explains a cancelled connection", () => {
    assert.match(String(accountLinkErrorMessage("access_denied")), /cancelled/);
  });

  it("falls back to a generic message", () => {
    assert.match(String(accountLinkErrorMessage("boom")), /Could not connect/);
  });
});
