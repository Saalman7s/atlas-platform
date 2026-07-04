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
  default = "http://192.168.1.72:8081/repository/npm/"
}

# Build all services by default
group "default" {
  targets = ["etebar", "payroll", "ai-print", "ai-print-api"]
}

# Common configuration for all targets
target "common" {
  context = "."
  network = "host"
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
  cache-from = ["type=local,src=.buildcache/ai-print-api"]
  cache-to   = ["type=local,dest=.buildcache/ai-print-api,mode=min"]
}
