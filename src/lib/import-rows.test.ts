import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeImportRows } from "./import-rows";

const base = {
  date: "2026-12-01",
  amount: "1250.50",
  type: "EXPENSE" as const,
  description: "Groceries",
  categoryName: "Groceries",
};

describe("normalizeImportRows", () => {
  it("normalises a valid row", () => {
    assert.deepEqual(normalizeImportRows([base]), {
      rows: [
        {
          date: "2026-12-01",
          amount: "1250.50",
          type: "EXPENSE",
          description: "Groceries",
          categoryName: "Groceries",
        },
      ],
      invalid: 0,
    });
  });

  it("normalises whole amounts to two decimals", () => {
    const { rows } = normalizeImportRows([{ ...base, amount: "1500" }]);

    assert.equal(rows[0].amount, "1500.00");
  });

  it("ignores the sign because the type decides", () => {
    const { rows } = normalizeImportRows([{ ...base, amount: "-1250.50" }]);

    assert.equal(rows[0].amount, "1250.50");
    assert.equal(rows[0].type, "EXPENSE");
  });

  it("accepts DD/MM/YYYY dates", () => {
    const { rows } = normalizeImportRows([{ ...base, date: "05/12/2026" }]);

    assert.equal(rows[0].date, "2026-12-05");
  });

  it("counts invalid dates, amounts and zero values", () => {
    const result = normalizeImportRows([
      { ...base, date: "not-a-date" },
      { ...base, amount: "0" },
      { ...base, amount: "abc" },
    ]);

    assert.equal(result.rows.length, 0);
    assert.equal(result.invalid, 3);
  });

  it("trims and truncates descriptions to 200 characters", () => {
    const { rows } = normalizeImportRows([
      { ...base, description: "  " + "a".repeat(300) + "  " },
    ]);

    assert.equal(rows[0].description?.length, 200);
  });

  it("treats empty description and category as null", () => {
    const { rows } = normalizeImportRows([
      { ...base, description: "   ", categoryName: "" },
    ]);

    assert.equal(rows[0].description, null);
    assert.equal(rows[0].categoryName, null);
  });
});
