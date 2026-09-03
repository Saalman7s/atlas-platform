import type { SiteSpec } from '../spec/schema';

/**
 * Generic `{{path.to.value}}` / `{{path.to.value|filter}}` substitution over an
 * arbitrary JSON tree. Deliberately shape-agnostic (works on Elementor page
 * trees, the WoodMart header-builder tree, and the flat theme-settings option
 * dump alike) — this is NOT Elementor tree editing in the sense
 * @aatilis/wp-cli's tree.ts solves (locating/replacing one node by id while
 * guarding against the mutate-while-walking bug class); it is a plain
 * recursive rebuild that only ever swaps an existing leaf/object *value*; it
 * never adds, removes, or reorders keys, so it can never produce the
 * self-referential-mutation shape that bug required.
 */

const PLACEHOLDER_RE = /\{\{([^{}]+)\}\}/g;
const WHOLE_PLACEHOLDER_RE = /^\{\{([^{}]+)\}\}$/;

type Filter = (value: unknown, spec: SiteSpec) => unknown;

const FILTERS: Record<string, Filter> = {
  /** "09935292734" -> "tel:+989935292734", matching the tel: hrefs baked into the template. */
  tel: (value) => {
    if (typeof value !== 'string') throw new Error(`tel filter expects a string, got ${typeof value}`);
    return `tel:+98${value.slice(1)}`;
  },
  /**
   * Absolute URL -> site-relative path, decoded back to raw Unicode. The
   * source data itself mixes percent-encoded absolute hrefs with raw-Persian
   * relative hrefs for the same page, so this must decode (not just strip
   * the origin) to reproduce the relative form byte-for-byte.
   */
  path: (value) => {
    if (typeof value !== 'string') throw new Error(`path filter expects a string, got ${typeof value}`);
    const pathname = value.replace(/^https?:\/\/[^/]+/, '');
    return decodeURIComponent(pathname);
  },
};

function getByPath(spec: SiteSpec, dotted: string): unknown {
  const parts = dotted.split('.');
  let cur: unknown = spec;
  for (const part of parts) {
    if (cur == null) {
      throw new Error(`placeholder path "${dotted}" resolves through null/undefined at "${part}"`);
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  if (cur === undefined) {
    throw new Error(`placeholder path "${dotted}" did not resolve to a value`);
  }
  return cur;
}

export function resolvePlaceholderExpr(spec: SiteSpec, expr: string): unknown {
  const [pathExpr, filterName] = expr.split('|');
  let value = getByPath(spec, pathExpr);
  if (filterName) {
    const filter = FILTERS[filterName];
    if (!filter) throw new Error(`unknown placeholder filter "${filterName}"`);
    value = filter(value, spec);
  }
  return value;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Deep-clones `node`, resolving every `{{...}}` placeholder against `spec`.
 * A leaf string that is *entirely* one placeholder resolves to the target's
 * native type (object/number/string); a placeholder embedded in a longer
 * string is interpolated as text.
 */
export function substitute<T>(node: T, spec: SiteSpec): T {
  if (Array.isArray(node)) {
    return node.map((item) => substitute(item, spec)) as unknown as T;
  }
  if (isPlainObject(node)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(node)) {
      out[key] = substitute(node[key], spec);
    }
    return out as unknown as T;
  }
  if (typeof node === 'string') {
    const whole = node.match(WHOLE_PLACEHOLDER_RE);
    if (whole) {
      return resolvePlaceholderExpr(spec, whole[1]) as unknown as T;
    }
    if (node.includes('{{')) {
      return node.replace(PLACEHOLDER_RE, (_match, expr: string) => String(resolvePlaceholderExpr(spec, expr))) as unknown as T;
    }
    return node;
  }
  return node;
}
