import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateAmountInput } from "./amount";

describe("validateAmountInput", () => {
  it("accepts whole numbers and amounts with one or two decimals", () => {
    for (const value of ["1", "0.01", "1250.50", "9999999999.99", "0001.5"]) {
      assert.equal(validateAmountInput(value), null, `expected valid: ${value}`);
    }
  });

  it("rejects empty, zero and negative amounts", () => {
    assert.match(String(validateAmountInput("")), /required/);
    assert.match(String(validateAmountInput("0")), /greater than zero/);
    assert.match(String(validateAmountInput("0.00")), /greater than zero/);
    assert.match(String(validateAmountInput("00.00")), /greater than zero/);
    assert.match(String(validateAmountInput("-5")), /digits/);
  });

  it("rejects more than two decimals", () => {
    assert.match(String(validateAmountInput("1.234")), /2 decimal places/);
  });

  it("rejects formatting characters", () => {
    assert.match(String(validateAmountInput("1,000")), /digits/);
    assert.match(String(validateAmountInput("₹100")), /digits/);
    assert.match(String(validateAmountInput("abc")), /digits/);
  });

  it("rejects amounts that overflow Decimal(12, 2)", () => {
    assert.match(String(validateAmountInput("10000000000")), /too large/);
    assert.equal(validateAmountInput("9999999999.99"), null);
  });

  it("can allow zero for amounts such as savings already set aside", () => {
    assert.equal(validateAmountInput("0", { allowZero: true }), null);
    assert.equal(validateAmountInput("0.00", { allowZero: true }), null);
    assert.match(String(validateAmountInput("0")), /greater than zero/);
  });
});
