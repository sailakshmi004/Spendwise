import type { NextRequest } from "next/server";

import { toCsv } from "@/lib/csv";
import { todayISODate } from "@/lib/dates";
import { getTransactionsForExport } from "@/lib/queries/transactions";
import { getSession } from "@/lib/session";
import { parseTransactionFilters } from "@/lib/transaction-filters";

/**
 * Downloads the transactions matching the current filters as CSV.
 *
 * The session is validated here because route handlers are public HTTP
 * endpoints; a signed-out request gets 401 instead of someone else's data.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const raw: Record<string, string | undefined> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    if (!(key in raw)) {
      raw[key] = value;
    }
  });

  const filters = parseTransactionFilters(raw);
  const items = await getTransactionsForExport(session.user.id, filters);

  const csv = toCsv(
    ["date", "type", "amount", "category", "description"],
    items.map((item) => [
      item.date,
      item.type,
      item.amount,
      item.category.name,
      item.description ?? "",
    ]),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="spendwise-transactions-${todayISODate()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
