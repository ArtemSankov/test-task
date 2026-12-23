---
name: nestjs-graphql
description: GraphQL conventions for this project (NestJS, Apollo, code-first). Use when configuring GraphQLModule, writing resolvers, object types, inputs, or anything that changes the GraphQL schema.
---

# GraphQL

## Schema

Give every field and argument an explicit type function: `() => Int` for ids
and counts, `() => DecimalScalar` for amounts. Do not set
`numberScalarMode: 'integer'`: `Int` cannot carry cents.

## Loading nested data

- `accounts`, `transactions` and `monthlyStats` are `@ResolveField`s, so a
  query pays only for what it selects.
- Compute balances and stats with SQL aggregates, one query for all accounts
  of a user.
- Avoid N+1: load per-account relations through `findUnique().relation()`,
  which Prisma batches within one tick.

## Errors

Report expected failures with `WalletError`, which sets `extensions.code`.
