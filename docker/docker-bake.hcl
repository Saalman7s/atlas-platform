# Docker Bake configuration for Atlas Platform
# Enables parallel builds with shared registry cache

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
  cache-from = [
    "type=registry,ref=${REGISTRY}/cache:buildcache"
  ]
  cache-to = [
    "type=registry,ref=${REGISTRY}/cache:buildcache,mode=max"
  ]
  network = "host"
  args = {
    NPM_REGISTRY = "${NPM_REGISTRY}"
  }
}

# Etebar Next.js app
target "etebar" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = [
    "${REGISTRY}/etebar:${TAG}",
    "${REGISTRY}/etebar:latest"
  ]
  args = {
    APP_NAME = "etebar"
  }
}

# Payroll Next.js app
target "payroll" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = [
    "${REGISTRY}/payroll:${TAG}",
    "${REGISTRY}/payroll:latest"
  ]
  args = {
    APP_NAME = "payroll"
  }
}

# AI Print Next.js app
target "ai-print" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nextjs"
  tags = [
    "${REGISTRY}/ai-print:${TAG}",
    "${REGISTRY}/ai-print:latest"
  ]
  args = {
    APP_NAME = "ai-print"
  }
}

# AI Print API NestJS service
target "ai-print-api" {
  inherits = ["common"]
  dockerfile = "docker/unified/Dockerfile.nestjs"
  tags = [
    "${REGISTRY}/ai-print-api:${TAG}",
    "${REGISTRY}/ai-print-api:latest"
  ]
}
