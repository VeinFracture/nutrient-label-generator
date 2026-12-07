# syntax=docker/dockerfile:1

FROM oven/bun:1.4.4-slim AS base
WORKDIR /app

FROM base AS dependencies
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile

FROM dependencies AS migration-build
COPY scripts/migrate.ts ./scripts/migrate.ts
RUN bun build ./scripts/migrate.ts --target=bun --outfile=/app/migrate.js

FROM base AS migrate
COPY --from=migration-build /app/migrate.js ./
COPY drizzle ./drizzle
USER bun
CMD ["bun", "migrate.js"]

FROM dependencies AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN --mount=type=cache,id=label-studio-next-build,target=/app/.next/cache,sharing=locked \
  NEXT_BUILD_STANDALONE=1 bun run build

FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=migrate /app/migrate.js ./
COPY --from=migrate /app/drizzle ./drizzle
RUN mkdir -p .next/cache && chown bun:bun .next/cache

USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["bun", "-e", "const response = await fetch(`http://127.0.0.1:${process.env.PORT}/auth/signed-out`, { redirect: 'manual' }); if (!response.ok) process.exit(1); await response.body?.cancel();"]

CMD ["sh", "-c", "bun migrate.js && exec bun server.js"]
