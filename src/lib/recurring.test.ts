import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  addMonthsClamped,
  advanceDueDate,
  daysBetween,
  recurringStatus,
} from "./recurring";

const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

describe("addMonthsClamped", () => {
  it("clamps to the last day of a shorter month", () => {
    assert.equal(iso(addMonthsClamped(utc("2026-01-31"), 1)), "2026-02-28");
  });

  it("keeps 29 February in a leap year", () => {
    assert.equal(iso(addMonthsClamped(utc("2024-01-31"), 1)), "2024-02-29");
  });

  it("clamps 29 February when the target year is not a leap year", () => {
    assert.equal(iso(addMonthsClamped(utc("2024-02-29"), 12)), "2025-02-28");
  });

  it("rolls across the year boundary", () => {
    assert.equal(iso(addMonthsClamped(utc("2026-12-31"), 3)), "2027-03-31");
  });

  it("keeps the day when both months have it", () => {
    assert.equal(iso(addMonthsClamped(utc("2026-11-15"), 1)), "2026-12-15");
  });
});

describe("advanceDueDate", () => {
  it("adds one week for WEEKLY", () => {
    assert.equal(iso(advanceDueDate(utc("2026-11-26"), "WEEKLY")), "2026-12-03");
  });

  it("adds one month for MONTHLY", () => {
    assert.equal(iso(advanceDueDate(utc("2026-11-26"), "MONTHLY")), "2026-12-26");
  });

  it("adds three months for QUARTERLY", () => {
    assert.equal(iso(advanceDueDate(utc("2026-11-30"), "QUARTERLY")), "2027-02-28");
  });

  it("adds one year for YEARLY", () => {
    assert.equal(iso(advanceDueDate(utc("2024-02-29"), "YEARLY")), "2025-02-28");
  });
});

describe("daysBetween", () => {
  it("counts whole days in both directions", () => {
    assert.equal(daysBetween(utc("2026-11-26"), utc("2026-11-30")), 4);
    assert.equal(daysBetween(utc("2026-11-30"), utc("2026-11-26")), -4);
  });
});

describe("recurringStatus", () => {
  const today = "2026-11-26";

  it("marks paused payments first", () => {
    assert.equal(recurringStatus("2026-01-01", today, false), "paused");
  });

  it("marks past due dates as overdue", () => {
    assert.equal(recurringStatus("2026-11-25", today, true), "overdue");
  });

  it("marks today as due today", () => {
    assert.equal(recurringStatus("2026-11-26", today, true), "dueToday");
  });

  it("marks the next seven days as due soon", () => {
    assert.equal(recurringStatus("2026-11-27", today, true), "dueSoon");
    assert.equal(recurringStatus("2026-12-03", today, true), "dueSoon");
  });

  it("marks later dates as upcoming", () => {
    assert.equal(recurringStatus("2026-12-04", today, true), "upcoming");
  });
});
