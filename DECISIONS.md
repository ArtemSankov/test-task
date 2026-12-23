# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.

## Money type

Chosen: `NUMERIC(38, 2)` in the database, `Decimal` in services, a `Decimal`
scalar serialized as a string in GraphQL (`prisma/schema.prisma`, `src/common/decimal.scalar.ts`,
`src/transactions/amount.ts`).

Float loses cents: in JavaScript `0.1 + 0.2` gives `0.30000000000000004`.
That is why it is `NUMERIC` in the database, `Decimal` in the services and a
string in the API. `NUMERIC` alone is not enough: a number from JSON is read
as a double, and on large amounts the cents are lost before our validation
even runs. At first the API returned `Float` with a limit of 1 trillion per
operation, but a bank cannot be limited like that, so the format was changed.

Alice's balance now comes as `"5723.68"`, with `Float` it would be `5723.68`.
The price of this decision: the client has to parse the string before doing
any math. One more limitation: all currencies have two decimal places.

## Primary keys and seed data

Chosen: `SERIAL` ids; sequences are moved past the seeded ids in
`prisma/migrations/20261223170000_money_numeric_sequences_indexes`.

The seed inserts rows with explicit `id`s, and the `SERIAL` sequence does not
move. The first new transaction would get `id` 1, which is already taken, and
fail on the primary key. A separate migration moves the sequences of three
tables past the maximum `id`; after it the first transaction got `id` 71. The
seed was not edited, because applied migrations must not be changed.

## Balance and available

Chosen: `balance` sums `COMPLETED` transactions; `available` also subtracts
outgoing `HELD` ones without a `COMPLETED` or `FAILED` child
(`src/accounts/accounts.service.ts`,
`src/accounts/accounts.repository.ts`).

`balance` is made up of `COMPLETED` transactions only. `available` shows how
much can be spent: open outgoing holds are subtracted from the balance. A hold
is closed if it has a child transaction (`parent_id`) with the status
`COMPLETED` (captured) or `FAILED` (cancelled). An incoming hold is not counted
anywhere: that money is not there yet.

Example, account 101: balance 5723.68, available 5423.68. The difference of
300 is hold 22. Hold 23 for 80.00 is closed by capture 24 for 64.50, the rest
is released. Hold 25 is cancelled by transaction 26.

## Monthly stats

Chosen: UTC months, one row per month and currency, `COMPLETED` only;
transfers between own accounts are excluded, refunds count as income in the
month they arrive (`src/stats/stats.repository.ts`).

Months are cut in UTC, so that the result does not depend on server settings.
For example, transaction 11 (January 31, 23:30 at -05) falls into February.

Transfers between own accounts are not counted: the money stayed with the user
(transaction 6, 1000 USD). Refunds count as income of the month they arrived in
(9, 13 and 21 for purchase 8). The alternative is to reduce the expense of the
month of the purchase, but then already closed months would change.

Currencies are not added up, because there are no exchange rates in the
database. Each currency has its own row, so a month can repeat; the `currency`
field tells the rows apart.

## Mutations and concurrency

Chosen: database transaction with `SELECT ... FOR UPDATE` on the accounts in
id order, no in-memory locks or cache (`src/transactions/transactions.service.ts`,
`src/accounts/accounts.repository.ts`).

Withdrawals and transfers run in a transaction: first `SELECT ... FOR UPDATE`
locks the accounts, then the balance is read, then the transaction is written.
The second withdrawal waits for the first one, even if it came to another
replica, and sees the new balance. Accounts are locked in ascending `id` order,
so opposite transfers do not deadlock.

The template suggested a lock and a cache in process memory, assuming that
nginx pins a client to a replica. `nginx.conf` does not do that, and different
clients can change the same account. Check: out of 20 concurrent withdrawals of
30 with a balance of 100, exactly 3 succeeded.

## Nested data in GraphQL

Chosen: `@ResolveField` per relation, SQL aggregates for balances and stats,
Prisma `findUnique` batching for transactions (`src/users/users.resolver.ts`,
`src/accounts/accounts.resolver.ts`).

Each relation is a separate `@ResolveField`, so a query pays only for what it
selects. Without `transactions`, 3 queries hit the database: the user, all of
their accounts with balances, the stats.

With `transactions` there are 7, both for one account and for four: there is no
N+1, because Prisma merges the `findUnique` calls into one `IN (...)`. Weak
spot: there is no pagination, and with a long history the response will get
large.

## Database initialization

Chosen: a one-off `migrate` service runs `prisma migrate deploy`; the
replicas start only after it succeeds (`docker-compose.yml`).

Migrations are run by a separate `migrate` service: it applies them once and
exits, and the replicas start only after it succeeds. If a migration fails, the
application does not start.

## Dockerfile

Chosen: multi-stage on `node:24-alpine` with two targets: `migrate` with the
Prisma CLI, `app` with production dependencies and the compiled app; both run
as the `node` user (`Dockerfile`).

The `app` image contains the compiled code and production dependencies. It does
not need the Prisma CLI, Jest or ESLint: migrations live in a separate image.
The size is 436 MB. A replica becomes healthy in about 3 seconds. The `migrate`
image is 1.31 GB, but it runs only for a few seconds at startup.

## Template conventions

Chosen: changed the `wallet`, `architecture`, `nestjs`, `nestjs-graphql`,
`prisma` and `docker` skills (`.claude/skills`).

We changed what was wrong or unnecessary:

- `wallet`: in-memory locks and cache do not work with two replicas, `number`
  loses cents;
- `nestjs-graphql`: `Int` cannot hold cents, loading everything in one query
  reads too much;
- `architecture`: three microservices and CQRS are excessive for one query and
  three mutations;
- `docker`: a single stage and migrations on every replica;
- `prisma`: the client is not stored in git but generated on install;
- `nestjs`: port 3001 instead of 3917, settings moved to `src/config`.

We kept `testing`, `git-commit` and `decisions`, and from `docker` the 17 second
healthcheck interval and `make` in the image.

## What I delegated

Chosen: implementation, tests and checks by Claude Code; review and decisions
by the owner.

Code, tests

I set the tasks, reviewed the code and made the decisions: the repository layer,
`entities`, `Decimal`, the unique name, amounts without a limit and as strings,
the multi-stage build, the separate migration service, the port. The split into
modules, the `available` and stats rules.

Checks: unit and e2e tests, the linter before a commit, queries against the
running stack, counting SQL queries in the PostgreSQL log.

## Data access layer

Chosen: resolver -> service -> repository; services define atomic operations
with `UnitOfWork` (`src/prisma/unit-of-work.ts`) and do not use Prisma.

A service is business logic, it should not know about the database. Now the
queries are in repositories, and the business types are in `entities`, without
Prisma and GraphQL. The rules can be checked with unit tests without a database.

The price: more files, and `UsersService` just calls the repository. Some of the
rules stayed in SQL (which hold is open, what goes into the stats), otherwise
all transactions would have to be read into memory.

## User names

Chosen: `users.name` is unique and case-sensitive (`prisma/schema.prisma`,
`prisma/migrations/20261223180000_unique_user_name`).

The API looks a user up by name, so a name must point to exactly one user.
Sorting and taking the first one would only hide duplicates. `Alice` and `alice`
are different users, in the seed they are two records.
