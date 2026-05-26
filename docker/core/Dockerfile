# ── Atlas Core Dev Image ──────────────────────────────────────────────────────
# base: node:22-bookworm (لوکال، از etebar-app:latest گرفته شده)
# node_modules از host به صورت ro mount می‌شود — نیازی به pnpm install نیست.
#
#   docker build --network=host -t atlas-core:dev -f docker/core/Dockerfile .
#
FROM docker.arvancloud.ir/node:22-bookworm

RUN npm install -g pnpm@10.33.0 typescript --registry http://192.168.1.72:8081/repository/npm/ --silent

WORKDIR /app
