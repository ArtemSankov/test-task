-- Store money exactly instead of as a binary floating point number
ALTER TABLE "transactions" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2);

-- The seed inserts explicit ids, which leaves the SERIAL sequences at 1 and
-- makes the first regular insert fail on the primary key
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX("id"), 1), MAX("id") IS NOT NULL) FROM "users";
SELECT setval(pg_get_serial_sequence('accounts', 'id'), COALESCE(MAX("id"), 1), MAX("id") IS NOT NULL) FROM "accounts";
SELECT setval(pg_get_serial_sequence('transactions', 'id'), COALESCE(MAX("id"), 1), MAX("id") IS NOT NULL) FROM "transactions";

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE INDEX "transactions_account_from_idx" ON "transactions"("account_from");

-- CreateIndex
CREATE INDEX "transactions_account_to_idx" ON "transactions"("account_to");

-- CreateIndex
CREATE INDEX "transactions_parent_id_idx" ON "transactions"("parent_id");
