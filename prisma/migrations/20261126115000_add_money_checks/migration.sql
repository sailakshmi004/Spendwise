-- Domain invariants that Prisma's schema language cannot express.
-- PostgreSQL enforces these for every write path, including manual SQL.

ALTER TABLE "transaction"
  ADD CONSTRAINT "transaction_amount_positive"
  CHECK ("amount" > 0);

ALTER TABLE "budget"
  ADD CONSTRAINT "budget_amount_positive"
  CHECK ("amount" > 0),
  ADD CONSTRAINT "budget_month_first_day"
  CHECK (EXTRACT(DAY FROM "month") = 1);

ALTER TABLE "savings_goal"
  ADD CONSTRAINT "savings_goal_target_amount_positive"
  CHECK ("targetAmount" > 0),
  ADD CONSTRAINT "savings_goal_saved_amount_non_negative"
  CHECK ("savedAmount" >= 0);

ALTER TABLE "recurring_payment"
  ADD CONSTRAINT "recurring_payment_amount_positive"
  CHECK ("amount" > 0);
