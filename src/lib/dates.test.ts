import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  currentMonthKey,
  formatDateLabel,
  formatMonthLabel,
  formatShortMonthLabel,
  monthRange,
  monthStart,
  parseISODate,
  previousMonths,
  resolveMonthParam,
  toISODate,
  todayISODate,
} from "./dates";

describe("todayISODate", () => {
  it("uses the app timezone (Asia/Kolkata), not UTC", () => {
    // 20:00 UTC on 26 Nov is 01:30 IST on 27 Nov.
    assert.equal(todayISODate(new Date("2026-11-26T20:00:00Z")), "2026-11-27");
    assert.equal(todayISODate(new Date("2026-11-26T18:29:00Z")), "2026-11-26");
  });
});

describe("currentMonthKey", () => {
  it("rolls into the new month at IST midnight", () => {
    assert.equal(currentMonthKey(new Date("2026-10-31T20:00:00Z")), "2026-11");
  });
});

describe("parseISODate", () => {
  it("parses a calendar day as UTC midnight", () => {
    assert.equal(parseISODate("2026-11-26").toISOString(), "2026-11-26T00:00:00.000Z");
  });

  it("rejects impossible dates and wrong formats", () => {
    assert.throws(() => parseISODate("2026-02-31"), /Invalid calendar date/);
    assert.throws(() => parseISODate("26-11-2026"), /YYYY-MM-DD/);
  });
});

describe("toISODate", () => {
  it("round-trips", () => {
    assert.equal(toISODate(parseISODate("2026-11-26")), "2026-11-26");
  });
});

describe("monthRange", () => {
  it("returns a half-open range for the month", () => {
    const { start, endExclusive } = monthRange("2026-11");
    assert.equal(toISODate(start), "2026-11-01");
    assert.equal(toISODate(endExclusive), "2026-12-01");
  });

  it("rolls over the year", () => {
    const { endExclusive } = monthRange("2026-12");
    assert.equal(toISODate(endExclusive), "2027-01-01");
  });

  it("rejects a bad month key", () => {
    assert.throws(() => monthRange("2026-13"), /YYYY-MM/);
    assert.throws(() => monthRange("2026-00"), /YYYY-MM/);
    assert.throws(() => monthRange("2026-11-01"), /YYYY-MM/);
  });
});

describe("labels", () => {
  it("formats month and date labels", () => {
    assert.equal(monthStart("2026-11").toISOString(), "2026-11-01T00:00:00.000Z");
    assert.equal(formatMonthLabel("2026-11"), "November 2026");
    assert.equal(formatDateLabel("2026-11-26"), "26 Nov 2026");
    assert.equal(formatShortMonthLabel("2026-11"), "Nov");
  });
});

describe("resolveMonthParam", () => {
  it("keeps a valid month", () => {
    assert.equal(resolveMonthParam("2026-10", "2026-01"), "2026-10");
  });

  it("takes the first value of a repeated parameter", () => {
    assert.equal(resolveMonthParam(["2026-10", "2026-11"], "2026-01"), "2026-10");
  });

  it("falls back for missing or invalid values", () => {
    assert.equal(resolveMonthParam(undefined, "2026-01"), "2026-01");
    assert.equal(resolveMonthParam("2026-13", "2026-01"), "2026-01");
    assert.equal(resolveMonthParam("not-a-month", "2026-01"), "2026-01");
  });
});

describe("previousMonths", () => {
  it("returns the trailing months oldest first", () => {
    assert.deepEqual(previousMonths("2026-11", 6), [
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
  });

  it("rolls across a year boundary", () => {
    assert.deepEqual(previousMonths("2026-02", 3), ["2025-12", "2026-01", "2026-02"]);
  });

  it("rejects invalid input", () => {
    assert.throws(() => previousMonths("2026-13", 6), /YYYY-MM/);
    assert.throws(() => previousMonths("2026-11", 0), /positive integer/);
  });
});
