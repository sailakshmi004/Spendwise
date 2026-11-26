import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hasActiveFilters, parseTransactionFilters } from "./transaction-filters";

describe("parseTransactionFilters", () => {
  it("keeps valid filters", () => {
    assert.deepEqual(
      parseTransactionFilters({
        q: "  milk ",
        type: "EXPENSE",
        categoryId: " cat_1 ",
        month: "2026-11",
      }),
      { q: "milk", type: "EXPENSE", categoryId: "cat_1", month: "2026-11" },
    );
  });

  it("drops unknown types and invalid months", () => {
    assert.deepEqual(
      parseTransactionFilters({ type: "TRANSFER", month: "2026-13" }),
      {},
    );
    assert.deepEqual(parseTransactionFilters({ month: "2026-11-01" }), {});
  });

  it("takes the first value of repeated parameters", () => {
    assert.deepEqual(parseTransactionFilters({ type: ["INCOME", "EXPENSE"] }), {
      type: "INCOME",
    });
  });

  it("ignores empty and whitespace-only values", () => {
    assert.deepEqual(parseTransactionFilters({ q: "   ", categoryId: "" }), {});
  });

  it("truncates overlong values instead of rejecting them", () => {
    const filters = parseTransactionFilters({
      q: "a".repeat(500),
      categoryId: "b".repeat(100),
    });

    assert.equal(filters.q?.length, 100);
    assert.equal(filters.categoryId?.length, 40);
  });
});

describe("hasActiveFilters", () => {
  it("is false for an empty filter set", () => {
    assert.equal(hasActiveFilters({}), false);
  });

  it("is true when any filter is present", () => {
    assert.equal(hasActiveFilters({ q: "milk" }), true);
    assert.equal(hasActiveFilters({ type: "INCOME" }), true);
    assert.equal(hasActiveFilters({ categoryId: "c1" }), true);
    assert.equal(hasActiveFilters({ month: "2026-11" }), true);
  });
});
