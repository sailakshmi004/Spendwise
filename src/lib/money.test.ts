import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatINR, parseAmount, toAmountString } from "./money";

describe("parseAmount", () => {
  it("accepts whole numbers and up to two decimals", () => {
    assert.equal(parseAmount("1250").toFixed(2), "1250.00");
    assert.equal(parseAmount("1250.5").toFixed(2), "1250.50");
    assert.equal(parseAmount(" 1250.55 ").toFixed(2), "1250.55");
  });

  it("rejects zero, negatives, extra decimals and non-numbers", () => {
    const cases: [string, RegExp][] = [
      ["0", /greater than zero/],
      ["0.00", /greater than zero/],
      ["-5", /digits/],
      ["1.234", /2 decimal places/],
      ["abc", /digits/],
      ["", /required/],
      ["1,250", /digits/],
    ];

    for (const [input, expected] of cases) {
      assert.throws(() => parseAmount(input), expected, `expected rejection: ${input}`);
    }
  });

  it("rejects amounts that overflow Decimal(12, 2)", () => {
    assert.throws(() => parseAmount("10000000000"), /too large/);
  });
});

describe("toAmountString", () => {
  it("returns a fixed two-decimal string", () => {
    assert.equal(toAmountString(parseAmount("99.9")), "99.90");
    assert.equal(toAmountString(null), "0.00");
  });
});

describe("formatINR", () => {
  it("formats using Indian digit grouping", () => {
    assert.equal(formatINR("1250.5"), "₹1,250.50");
    assert.equal(formatINR("12345678.90"), "₹1,23,45,678.90");
    assert.equal(formatINR(null), "₹0.00");
  });
});
