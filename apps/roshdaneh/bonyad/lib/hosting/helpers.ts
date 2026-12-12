// Source: apps/etebar/lib/helpers.ts
export function toAbsoluteUrl(pathname: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_PATH
  if (baseUrl && baseUrl !== '/') return `${baseUrl}${pathname}`
  return pathname
}

export function getInitials(name: string | null | undefined, count = 2): string {
  if (!name) return ''
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, count)
    .map((part) => part[0] ?? '')
    .join('')
}
