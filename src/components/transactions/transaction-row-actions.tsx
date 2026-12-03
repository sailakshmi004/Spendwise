import { Pencil, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { Button } from "@/components/ui/button";
import { deleteTransactionAction } from "@/lib/actions/transactions";
import type { CategoryOption, TransactionListItem } from "@/lib/queries/transactions";

export function TransactionRowActions({
  transaction,
  categories,
}: {
  transaction: TransactionListItem;
  categories: CategoryOption[];
}) {
  const label = transaction.description || transaction.category.name;

  return (
    <div className="flex items-center justify-end gap-1">
      <TransactionFormDialog
        categories={categories}
        transaction={transaction}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${label}`}>
            <Pencil className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${label}`}>
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        }
        title="Delete transaction?"
        description="This permanently removes the transaction. This cannot be undone."
        confirmLabel="Delete"
        successMessage="Transaction deleted"
        action={deleteTransactionAction}
        fields={{ id: transaction.id }}
      />
    </div>
  );
}
