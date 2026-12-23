-- The API looks users up by name, so a name must identify exactly one user.
-- The comparison is case-sensitive: 'Alice' and 'alice' are different users.
-- CreateIndex
CREATE UNIQUE INDEX "users_name_key" ON "users"("name");
