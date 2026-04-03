FROM node:22-alpine AS builder

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/tsconfig.base.json packages/tsconfig.base.json
COPY services/ai-print-api/package.json services/ai-print-api/package.json
COPY packages/ai-print/core/package.json packages/ai-print/core/package.json
COPY packages/ai-print/prompt-engine/package.json packages/ai-print/prompt-engine/package.json
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/package.json
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/package.json
COPY packages/core/wp/package.json packages/core/wp/package.json

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm --filter @aipp/core build \
  && pnpm --filter @aipp/prompt-engine build \
  && pnpm --filter @aipp/ai-providers build \
  && pnpm --filter @aipp/image-pipeline build \
  && pnpm --filter @atlas/wp build \
  && pnpm --filter @atlas/ai-print-api exec prisma generate --schema prisma/schema.prisma \
  && pnpm --filter @atlas/ai-print-api build

FROM node:22-alpine AS runner

RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app /app

WORKDIR /app/services/ai-print-api
EXPOSE 4010
CMD ["node", "dist/main.js"]
