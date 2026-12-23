---
name: prisma
description: Prisma conventions for this project. Use when editing schema.prisma, creating migrations, writing seed data, or touching PrismaService.
---

# Prisma

## Generated client

The generated client is not committed (`src/generated` is in `.gitignore`).
`postinstall` generates it into `src/generated/prisma`, locally and in the
Docker image; `package-lock.json` pins the Prisma version, so the result is
the same everywhere.

- Run `npx prisma generate` after changing `schema.prisma`.
- Keep `moduleFormat` and `importFileExtension` explicit in the generator:
  otherwise they depend on `tsconfig.json`, which is not there yet when the
  Docker image installs dependencies.

## Migrations

- Schema and data changes are both Prisma migrations under
  `prisma/migrations/`; there is no separate seed script.
- Never edit a migration that has already been applied; add a new one.
