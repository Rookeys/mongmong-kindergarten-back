FROM node:24-alpine AS base
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS prod-deps
RUN pnpm install --prod --frozen-lockfile

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 4000
# 마이그레이션을 먼저 적용하고 서버를 띄운다. 마이그레이션이 실패하면 서버도 뜨지 않는다
# ponytail: 서버가 한 대일 때만 안전하다. 여러 대가 되면 마이그레이션을 별도 작업으로 뺀다
CMD ["sh", "-c", "node node_modules/typeorm/cli.js migration:run -d dist/data-source.js && exec node dist/main"]
