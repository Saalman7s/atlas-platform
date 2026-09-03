/**
 * POSIX single-quote shell escaping. Wraps the value in single quotes and
 * replaces every embedded single quote with '\'' (close quote, escaped
 * literal quote, reopen quote) — the only escaping needed inside single
 * quotes, since nothing else is special there (no $, `, \, or newline
 * expansion). This is the sole point through which any dynamic value must
 * pass before being interpolated into a `wp` command string.
 */
export function shellEscapeArg(value: string): string {
  return `'${value.split("'").join(`'\\''`)}'`;
}
