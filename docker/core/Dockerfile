# syntax=docker/dockerfile:1.7-labs
# ── Atlas Core Dev Image ──────────────────────────────────────────────────────
# base: node:22-bookworm (لوکال، از etebar-app:latest گرفته شده)
# node_modules از host به صورت ro mount می‌شود — نیازی به pnpm install نیست.
#
#   docker build --network=host --add-host=host.docker.internal:host-gateway \
#     -t atlas-core:dev -f docker/core/Dockerfile .
#
# NPM_REGISTRY (پیش‌فرض host.docker.internal — به‌جای localhost یا IP شبکه‌ای
# که با هر جابه‌جایی شبکه عوض می‌شود؛ Docker خودش host.docker.internal را به
# gateway واقعی host resolve می‌کند، فقط با --add-host=...:host-gateway بالا):
# منبع واحد این مقدار scripts/dev/set-npm-registry.sh است که همه‌جا (اینجا،
# docker/prod/*, docker/.npmrc, .npmrc ریشه, docker-bake.hcl) را یکجا عوض می‌کند.
FROM docker.arvancloud.ir/node:22-bookworm

ARG NPM_REGISTRY=http://host.docker.internal:8081/repository/npm/
ENV npm_config_registry=${NPM_REGISTRY}
ENV COREPACK_NPM_REGISTRY=${NPM_REGISTRY}
RUN --mount=type=cache,id=corepack-cache,target=/root/.cache/node/corepack \
    corepack enable && corepack prepare pnpm@11.5.0 --activate && \
    npm install -g typescript --registry ${NPM_REGISTRY} --silent

WORKDIR /app
