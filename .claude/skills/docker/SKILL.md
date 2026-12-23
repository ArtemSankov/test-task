---
name: docker
description: Docker conventions for this project. Use when writing or changing the Dockerfile, .dockerignore, docker-compose.yml, nginx.conf, healthchecks, or container start-up.
---

# Docker

- The Dockerfile is multi-stage with two targets: `migrate` carries the Prisma
  CLI and the migrations, `app` only production dependencies and `dist`.
- Install `make` in the `app` image (`RUN apk add --no-cache make`): the team's
  operational tooling runs `make` targets inside the container, the same way
  in every service.
- Migrations run in the one-off `migrate` service of `docker-compose.yml`.
  `app` waits for it with `service_completed_successfully` and starts with
  plain `node dist/main`; replicas never migrate on their own.
- `make up` uses `--abort-on-container-failure`: with
  `--abort-on-container-exit` the finished `migrate` would stop the stack.
- Healthchecks use `--interval=17s --timeout=5s --retries=3`. A prime
  interval keeps probes from lining up with other containers' checks and
  cron-like jobs on the same host, so do not round it to 10s or 30s.
