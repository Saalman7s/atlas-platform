# Docker Bake configuration for Atlas Platform
# Enables parallel builds with a shared build cache.
#
# Cache note: registry cache export (type=registry) requires a buildx
# container driver; the default "docker" driver does not support it
# (confirmed broken previously — see docs/core/TURBOREPO_SUMMARY.md).
# Until the builder is switched to docker-container, we use a local
# cache dir per service instead — still shared across builds on the
# same machine/CI runner, just not shared across machines.

variable "TAG" {
  default = "latest"
}

variable "REGISTRY" {
  default = "registry.aatilis.ir/atlas"
}

variable "NPM_REGISTRY" {
  default = "http://host.docker.internal:8081/repository/npm/"
}

# aatilis-panel only: client-visible base domain baked into the build (Next
# inlines NEXT_PUBLIC_* vars at build time, so this must match whatever
# AATILIS_PANEL_BASE_DOMAIN the image will run with — see
# scripts/deploy/turbo-build.sh, which exports this before invoking bake).
variable "NEXT_PUBLIC_PANEL_BASE_DOMAIN" {
  default = "aatilis.ir"
}

# pnpm store cache: uses BuildKit `--mount=type=cache,id=pnpm-store` in each
# Dockerfile's pnpm invocations (populated incrementally by pnpm itself, no
# upfront bulk transfer). A host-directory bind-mount via named context was
# tried and reverted — even though it isn't touched by `docker builder
# prune`/`docker system prune`, BuildKit's local-context transport re-syncs
# the ENTIRE directory through the client↔daemon session on every separate
# `docker buildx bake` invocation (not just once ever — confirmed by testing:
# a second, back-to-back invocation re-transferred the full 6.6GB store from
# scratch). With ~180k small files in a real pnpm store that transfer alone
# took 5+ minutes each time, which defeats the point of avoiding repeat cost.
#
# `type=cache` mounts DO get wiped by `docker builder prune` / `docker
# system prune` (this repo's builder uses the default "docker" driver, so
# its cache lives inside dockerd itself — confirmed via `docker buildx ls`).
# If that matters, avoid those two specific commands for routine cleanup —
# `docker image prune -a` and `docker container prune` leave the build cache
# untouched and cover most disk-reclaim needs without losing it.

# Build all services by default
group "default" {
  targets = ["etebar", "payroll", "ai-print", "ai-print-api", "mizban", "aatilis-panel", "onboarding-uzify", "kalapix", "kalapix-api", "kalapix-worker"]
}

# Common configuration for all targets
#
# add-hosts: maps host.docker.internal -> the docker0 bridge gateway IP
# (host-gateway is a special value Docker resolves at container-start time,
# not a fixed IP) so the build can always reach services on the host machine
# (e.g. the local Nexus npm mirror) without hardcoding the host's LAN IP —
# which changes depending on which network/wifi the machine is on. See
# NPM_REGISTRY below and scripts/dev/set-npm-registry.sh.
target "common" {
  context   = "."
  network   = "host"
  add-hosts = ["host.docker.internal:host-gateway"]
  args = {
    NPM_REGISTRY = "${NPM_REGISTRY}"
  }
}

# Etebar Next.js app
target "etebar" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/etebar:${TAG}",
    "${REGISTRY}/etebar:latest"
  ]
  args = {
    APP_NAME = "etebar"
  }
  cache-from = ["type=local,src=.buildcache/etebar"]
  cache-to   = ["type=local,dest=.buildcache/etebar,mode=min"]
}

# Payroll Next.js app
target "payroll" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/payroll:${TAG}",
    "${REGISTRY}/payroll:latest"
  ]
  args = {
    APP_NAME = "payroll"
  }
  cache-from = ["type=local,src=.buildcache/payroll"]
  cache-to   = ["type=local,dest=.buildcache/payroll,mode=min"]
}

# AI Print Next.js app
target "ai-print" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/ai-print:${TAG}",
    "${REGISTRY}/ai-print:latest"
  ]
  args = {
    APP_NAME = "ai-print"
  }
  cache-from = ["type=local,src=.buildcache/ai-print"]
  cache-to   = ["type=local,dest=.buildcache/ai-print,mode=min"]
}

# AI Print API NestJS service
target "ai-print-api" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile.api"
  tags = [
    "${REGISTRY}/ai-print-api:${TAG}",
    "${REGISTRY}/ai-print-api:latest"
  ]
  args = {
    SERVICE_NAME = "ai-print-api"
    PRISMA_APP   = "ai-print"
    SERVICE_PORT = "4010"
  }
  cache-from = ["type=local,src=.buildcache/ai-print-api"]
  cache-to   = ["type=local,dest=.buildcache/ai-print-api,mode=min"]
}

# Mizban Next.js app
target "mizban" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/mizban:${TAG}",
    "${REGISTRY}/mizban:latest"
  ]
  args = {
    APP_NAME = "mizban"
  }
  cache-from = ["type=local,src=.buildcache/mizban"]
  cache-to   = ["type=local,dest=.buildcache/mizban,mode=min"]
}

# Vakil-Yar / «وکالت خانه» — law-office platform Next.js app.
# Schema dir matches APP_NAME exactly, so PRISMA_APP is left at its default.
target "vakil-yar" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/vakil-yar:${TAG}",
    "${REGISTRY}/vakil-yar:latest"
  ]
  args = {
    APP_NAME = "vakil-yar"
  }
  cache-from = ["type=local,src=.buildcache/vakil-yar"]
  cache-to   = ["type=local,dest=.buildcache/vakil-yar,mode=min"]
}

# Aatilis Panel Next.js app
target "aatilis-panel" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/aatilis-panel:${TAG}",
    "${REGISTRY}/aatilis-panel:latest"
  ]
  args = {
    APP_NAME = "aatilis-panel"
    # aatilis-panel's Prisma schema lives at packages/core/database/prisma/aatilis
    # (not .../aatilis-panel) — every other app's schema dir matches APP_NAME.
    PRISMA_APP = "aatilis"
    NEXT_PUBLIC_PANEL_BASE_DOMAIN = "${NEXT_PUBLIC_PANEL_BASE_DOMAIN}"
  }
  cache-from = ["type=local,src=.buildcache/aatilis-panel"]
  cache-to   = ["type=local,dest=.buildcache/aatilis-panel,mode=min"]
}

# Onboarding Uzify — lightweight marketing/signup Next.js app, no database
# (see docker/prod/Dockerfile.static for why it has its own Dockerfile).
target "onboarding-uzify" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile.static"
  tags = [
    "${REGISTRY}/onboarding-uzify:${TAG}",
    "${REGISTRY}/onboarding-uzify:latest"
  ]
  args = {
    APP_NAME = "onboarding-uzify"
  }
  cache-from = ["type=local,src=.buildcache/onboarding-uzify"]
  cache-to   = ["type=local,dest=.buildcache/onboarding-uzify,mode=min"]
}

# KalaPix Next.js frontend
target "kalapix" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/kalapix:${TAG}",
    "${REGISTRY}/kalapix:latest"
  ]
  args = {
    APP_NAME = "kalapix"
  }
  cache-from = ["type=local,src=.buildcache/kalapix"]
  cache-to   = ["type=local,dest=.buildcache/kalapix,mode=min"]
}

# KalaPix API NestJS service
target "kalapix-api" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile.api"
  tags = [
    "${REGISTRY}/kalapix-api:${TAG}",
    "${REGISTRY}/kalapix-api:latest"
  ]
  args = {
    SERVICE_NAME        = "kalapix-api"
    PRISMA_APP          = "kalapix"
    SERVICE_PORT        = "4020"
    SERVICE_HEALTH_PATH = "/health"
  }
  cache-from = ["type=local,src=.buildcache/kalapix-api"]
  cache-to   = ["type=local,dest=.buildcache/kalapix-api,mode=min"]
}

# KalaPix BullMQ scraping/sync worker (Playwright-based runner)
target "kalapix-worker" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile.kalapix-worker"
  tags = [
    "${REGISTRY}/kalapix-worker:${TAG}",
    "${REGISTRY}/kalapix-worker:latest"
  ]
  args = {
    SERVICE_NAME = "kalapix-worker"
    PRISMA_APP   = "kalapix"
  }
  cache-from = ["type=local,src=.buildcache/kalapix-worker"]
  cache-to   = ["type=local,dest=.buildcache/kalapix-worker,mode=min"]
}
