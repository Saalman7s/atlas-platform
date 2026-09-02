import type { ElementorNode } from './types';

/**
 * Elementor always stores `_elementor_data` as a raw JSON string starting
 * with `[{`. PHP's json_encode() needs JSON_UNESCAPED_UNICODE |
 * JSON_UNESCAPED_SLASHES to avoid mangling Persian text and URLs into
 * escaped form. JS's JSON.stringify already behaves that way by default
 * (it never escapes non-ASCII characters or forward slashes) — this
 * wrapper exists so the equivalence is explicit and tested, not assumed.
 */
export function encodeElementorData(data: ElementorNode[]): string {
  return JSON.stringify(data);
}
