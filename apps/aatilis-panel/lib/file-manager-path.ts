import type { Site } from '@prisma/aatilis-client'
import path from 'path'

const DEFAULT_WWW_ROOT = '/www/wwwroot'

export function getAaPanelWwwRoot(): string {
  return process.env.AAPANEL_WWW_ROOT || DEFAULT_WWW_ROOT
}

export function resolveSiteBasePath(site: Pick<Site, 'domain' | 'subdomain'>) {
  const root = getAaPanelWwwRoot()

  if (site.domain) {
    return `${root}/${site.domain}`
  }

  return `${root}/${site.subdomain}`
}

export function resolveSafePath(base: string, userPath: string) {
  const normalized = path.posix.normalize('/' + userPath)

  const fullPath = path.posix.join(base, normalized)

  if (!fullPath.startsWith(base)) {
    throw new Error('Invalid path')
  }

  return fullPath
}
