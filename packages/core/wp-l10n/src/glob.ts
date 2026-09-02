import { sep } from 'node:path'

// جایگزین سبک minimatch — فقط الگوهایی را پشتیبانی می‌کند که در src/rules استفاده
// شده‌اند (**، *، پسوند ثابت). یک glob engine عمومی نیست.
export function globToRegExp(glob: string): RegExp {
  let out = '^'
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      out += '.*'
      i++
      if (glob[i + 1] === '/') i++
      continue
    }
    if (c === '*') {
      out += '[^/]*'
      continue
    }
    if ('.+^${}()|[]\\'.includes(c)) {
      out += '\\' + c
      continue
    }
    out += c
  }
  out += '$'
  return new RegExp(out)
}

export function matchesAnyGlob(relativePath: string, globs: string[]): boolean {
  const posixPath = relativePath.split(sep).join('/')
  return globs.some((glob) => globToRegExp(glob).test(posixPath))
}
