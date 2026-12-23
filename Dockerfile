FROM node:24-alpine AS deps

# openssl is required by the Prisma schema engine
RUN apk add --no-cache openssl

WORKDIR /app

# The postinstall script generates the Prisma client from the schema
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci


# One-off job: applies the migrations and exits
FROM deps AS migrate

USER node
CMD ["npx", "prisma", "migrate", "deploy"]


FROM deps AS build

COPY . .
# The Prisma CLI is an optional peer of @prisma/client, so omitting only the
# dev dependencies would keep it
RUN npm run build \
  && npm prune --omit=dev --omit=optional --ignore-scripts


FROM node:24-alpine AS app

RUN apk add --no-cache make

WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json Makefile ./

USER node
EXPOSE 3001

# Frequent probes during start-up only, so that nginx does not wait 17s
HEALTHCHECK --interval=17s --timeout=5s --retries=3 --start-period=60s --start-interval=1s \
  CMD wget -qO /dev/null --header 'content-type: application/json' \
    --post-data '{"query":"{ ping }"}' http://127.0.0.1:3001/graphql

CMD ["node", "dist/main"]
