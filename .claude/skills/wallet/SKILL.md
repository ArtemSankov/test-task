---
name: wallet
description: Wallet domain conventions: amounts, balance checks and locking. Use when implementing deposit, withdrawal or transfer mutations, computing balance or available, or touching anything that reads or writes money.
---

# Wallet

## Amounts

Amounts are `NUMERIC(38, 2)` in PostgreSQL, `Decimal` in the services and
strings such as `"100.50"` in GraphQL. Never convert them to `number`: it
loses cents in large amounts. Validate input with `assertValidAmount`.

## Balance

- `balance` is the sum of `COMPLETED` transactions.
- `available` is `balance` minus outgoing `HELD` transactions without a
  `COMPLETED` or `FAILED` child. Incoming holds count towards neither.

## Mutations

- Run every mutation in `UnitOfWork.run()`: lock the account rows with
  `SELECT ... ORDER BY id FOR UPDATE`, then read the balance in a separate
  statement, then insert the transaction row.
- Lock all accounts of an operation at once and in id order, so that
  opposite transfers cannot deadlock.
- Do not lock or cache balances in process memory: the app runs in several
  replicas, nginx does not pin clients to one of them, and different
  clients can change the same account.
