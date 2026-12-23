---
name: nestjs
description: NestJS structure and bootstrap conventions for this project. Use when creating modules, services or providers, editing main.ts or app.module.ts, or adding configuration and environment variables.
---

# NestJS

## Bootstrap

- The HTTP port defaults to `3001`: set in `src/config/app.config.ts`.
  3000 collides with the frontend dev server in the shared local setup,
  so keep `3001` everywhere it appears (`app.config.ts`, `.env.example`,
  Dockerfile, README).
- Enable shutdown hooks with `app.enableShutdownHooks()`.
- Log the URL the app listens on once startup completes.

## Configuration

- All settings live in `src/config/<name>.config.ts` as `registerAs`
  factories, loaded by the global `ConfigModule` in `app.module.ts`. They
  apply defaults and validate, so a bad value stops the app at start.
- Only these files read `process.env`. Everything else injects the config:
  `@Inject(databaseConfig.KEY) config: ConfigType<typeof databaseConfig>`.
- Add every new variable to `.env.example`.
