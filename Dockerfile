# Multi-stage production build for Docker Quest (Read-Only App)
FROM node:26-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:26-bookworm-slim

ARG PORT=9012

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY public ./public

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=${PORT}
ENV ADAPTER=auto
ENV SQLITE_PATH=/app/data/docker-quest.sqlite

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 9012) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "--no-warnings", "dist/server.js"]
