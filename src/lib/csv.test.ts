import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseCsvAmount, parseCsvDate, toCsv } from "./csv";

describe("toCsv", () => {
  it("writes a header and rows with CRLF", () => {
    assert.equal(
      toCsv(["a", "b"], [["1", "2"]]),
      "a,b\r\n1,2\r\n",
    );
  });

  it("quotes commas, quotes and newlines", () => {
    assert.equal(
      toCsv(["x"], [["a,b"], ['say "hi"'], ["line1\nline2"]]),
      'x\r\n"a,b"\r\n"say ""hi"""\r\n"line1\nline2"\r\n',
    );
  });

  it("handles empty values", () => {
    assert.equal(toCsv(["a", "b"], [["", "x"]]), "a,b\r\n,x\r\n");
  });
});

describe("parseCsvDate", () => {
  it("accepts ISO dates", () => {
    assert.equal(parseCsvDate("2026-11-05"), "2026-11-05");
  });

  it("accepts DD/MM/YYYY and DD-MM-YYYY", () => {
    assert.equal(parseCsvDate("05/11/2026"), "2026-11-05");
    assert.equal(parseCsvDate("5-11-2026"), "2026-11-05");
  });

  it("rejects impossible or ambiguous dates", () => {
    assert.equal(parseCsvDate("2026-02-30"), null);
    assert.equal(parseCsvDate("31/04/2026"), null);
    assert.equal(parseCsvDate("hello"), null);
    assert.equal(parseCsvDate(""), null);
  });
});

describe("parseCsvAmount", () => {
  it("accepts plain, grouped and prefixed amounts", () => {
    assert.equal(parseCsvAmount("1250.50"), "1250.50");
    assert.equal(parseCsvAmount("₹1,250.50"), "1250.50");
    assert.equal(parseCsvAmount(" 1,250 "), "1250");
  });

  it("keeps negative signs and parentheses", () => {
    assert.equal(parseCsvAmount("-500"), "-500");
    assert.equal(parseCsvAmount("(500.00)"), "-500.00");
    assert.equal(parseCsvAmount("+250"), "250");
  });

  it("rejects zero and malformed amounts", () => {
    assert.equal(parseCsvAmount("0"), null);
    assert.equal(parseCsvAmount("abc"), null);
    assert.equal(parseCsvAmount("1.234"), null);
    assert.equal(parseCsvAmount(""), null);
  });
});
