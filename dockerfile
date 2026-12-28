# ---- этап 1: сборка клиента ----
FROM node:22-alpine AS client-build
WORKDIR /build
COPY fitlife-react/package.json fitlife-react/package-lock.json ./
RUN npm ci
COPY fitlife-react/ ./
RUN npm run build

# ---- этап 2: production-зависимости сервера ----
FROM node:22-alpine AS server-deps
WORKDIR /deps
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# ---- этап 3: итоговый образ ----
FROM node:22-alpine
ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app/server

COPY --from=server-deps /deps/node_modules ./node_modules
COPY server/ ./
# app.js ищет собранный клиент по пути ../../fitlife-react/dist
COPY --from=client-build /build/dist /app/fitlife-react/dist

RUN mkdir -p /app/server/data && chown -R node:node /app
USER node

EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]