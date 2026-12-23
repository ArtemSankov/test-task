---
name: architecture
description: Target architecture of this project. Use when planning or scaffolding the application, choosing the project structure, splitting code into modules, or implementing a feature end to end.
---

# Architecture

- One Nest application under `src/`, one module per entity: `users`,
  `accounts`, `transactions`, `stats`. Each has `<name>.module.ts`,
  `<name>.resolver.ts`, `<name>.service.ts` and `<name>.repository.ts`, object
  types in `models/` and
  inputs in `dto/`. Code shared by several modules lives in `common/`;
  `PrismaModule` is global.
- Layers: resolver -> service -> repository. Resolvers only map GraphQL to
  services. Services hold the business rules and never use `PrismaService`,
  SQL or the generated client. Repositories hold all queries, return
  entities and decide nothing.
- Business types live in `entities/<name>.entity.ts` and are named plainly
  (`Account`, `Transaction`). They depend on neither Prisma nor GraphQL;
  the GraphQL classes in `models/` carry the `Model` suffix.
- A service makes several calls atomic with `UnitOfWork.run()`; repositories
  get their client from `UnitOfWork`, so nobody passes a transaction around.
- Entities use `Decimal` from `common/decimal.ts`. Repositories convert Prisma rows
  to entities (`*.mapper.ts` when shared); do not import Prisma
  anywhere else.
- Module imports go one way: `users` -> `accounts`, `stats` and
  `transactions` -> `accounts`. Do not introduce cycles or `forwardRef`.
- Scale by running more replicas, so keep no state in process memory.
- Money rules (amounts, locking) are in the `wallet` skill.
