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

# localhost, not host.docker.internal: every target builds with network=host
# (target "common" below), so the build sandbox's localhost IS the build host,
# and a Nexus running there answers on localhost:8081. Override per build host
# with NPM_REGISTRY=... in the environment (bake reads it like the HCL var).
variable "NPM_REGISTRY" {
  default = "http://localhost:8081/repository/npm/"
}

# aatilis-panel only: client-visible base domain baked into the build (Next
# inlines NEXT_PUBLIC_* vars at build time, so this must match whatever
# AATILIS_PANEL_BASE_DOMAIN the image will run with — see
# scripts/deploy/turbo-build.sh, which exports this before invoking bake).
# رجیستری ایمیج پایه (node:22-*): لپ‌تاپ nexus ی محلی (localhost:5001)؛ در CI ی
# forge (act، GITHUB_ACTIONS=true) آن nexus نیست ⇒ میرر arvan، همان NODE_IMAGE ی
# ci.yml. با env ی BASE_IMAGE_REGISTRY هم می‌شود بازنویسی کرد. — CORE-M112
variable "GITHUB_ACTIONS" {
  default = ""
}
variable "BASE_IMAGE_REGISTRY" {
  default = GITHUB_ACTIONS == "true" ? "docker.arvancloud.ir" : "localhost:5001"
}
# forge به deb.debian.org نمی‌رسد (apt ی stage ی runner) ⇒ در CI میرر arvan،
# همان که deploy-onprem-remote.sh برای vakil-yar می‌دهد. لپ‌تاپ: خالی. — CORE-M112
variable "APT_MIRROR" {
  default = GITHUB_ACTIONS == "true" ? "http://mirror.arvancloud.ir" : ""
}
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
  targets = ["etebar", "bazaar", "payroll", "ai-print", "ai-print-api", "mizban", "aatilis-panel", "kalapix", "kalapix-api", "kalapix-worker"]
}

# Common configuration for all targets
#
# network=host: the build sandbox shares the build host's network, so
# services on that host (the local Nexus npm mirror) are reached at localhost
# — see NPM_REGISTRY above. There is deliberately no add-hosts entry for
# host.docker.internal: `docker buildx bake` drops add-hosts when network=host
# (measured 1405-07-13 on Docker 29.8.2 / buildx 0.37.1, both on the laptop
# and on the office build server — the sandbox /etc/hosts holds only
# localhost). The old host.docker.internal default only worked on the laptop
# because its systemd-resolved stub (127.0.0.53) serves the laptop's own
# /etc/hosts line over DNS; on a host with an external resolver it was
# ENOTFOUND at the first corepack/npm step.
target "common" {
  context = "."
  network = "host"
  args = {
    NPM_REGISTRY        = "${NPM_REGISTRY}"
    BASE_IMAGE_REGISTRY = "${BASE_IMAGE_REGISTRY}"
    APT_MIRROR          = "${APT_MIRROR}"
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

# Bazaar Next.js app (CORE-M107 بند ۰ب — same shape as etebar, which previously
# built only through scripts/deploy/deploy-bazaar-onprem.sh's own plain `docker
# build -f docker/prod/Dockerfile --build-arg APP_NAME=bazaar` and had no bake
# target, so ci.yml's grep over `^target "..."` never saw it and never built it
# in CI; that build-arg shape matches APP_NAME=bazaar exactly, same as etebar).
target "bazaar" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/bazaar:${TAG}",
    "${REGISTRY}/bazaar:latest"
  ]
  args = {
    APP_NAME = "bazaar"
  }
  cache-from = ["type=local,src=.buildcache/bazaar"]
  cache-to   = ["type=local,dest=.buildcache/bazaar,mode=min"]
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

# رشدانه — the community reading app (apps/roshdaneh); bonyad-roshd.ir runs this app.
target "roshdaneh" {
  inherits   = ["common"]
  dockerfile = "docker/prod/Dockerfile"
  tags = [
    "${REGISTRY}/roshdaneh:${TAG}",
    "${REGISTRY}/roshdaneh:latest"
  ]
  args = {
    APP_NAME           = "roshdaneh"
    PRISMA_EXTRA_APPS  = "bonyad-roshd mizban"
  }
  cache-from = ["type=local,src=.buildcache/roshdaneh"]
  cache-to   = ["type=local,dest=.buildcache/roshdaneh,mode=min"]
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
