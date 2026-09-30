/** Correct query-string boolean coercion for `@Transform`.
 *
 * `@Type(() => Boolean)` silently maps `"false"` → `true` because
 * `Boolean("false") === true` in JavaScript — query strings are always
 * strings, so a custom transform is needed (same fix as
 * products-query.dto.ts, commit 18b44ea2).
 *
 * Usage: replace `@Type(() => Boolean)` with `@Transform(toBoolean)`.
 */
export function toBoolean({ value }: { value: unknown }): boolean | undefined {
  if (value === 'false' || value === '0' || value === false) return false;
  if (value === 'true' || value === '1' || value === true) return true;
  return undefined;
}
