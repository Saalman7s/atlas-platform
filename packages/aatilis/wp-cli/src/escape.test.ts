import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { shellEscapeArg } from './escape';

/**
 * These tests hand the escaped argument to a real bash process and check
 * that it round-trips byte-for-byte through `printf '%s'`. That is the only
 * way to actually prove the escaping is safe — asserting against the
 * escaped string's shape only proves our assumptions about bash quoting,
 * not bash's actual behavior.
 */
function roundTripThroughBash(value: string): string {
  const escaped = shellEscapeArg(value);
  return execFileSync('bash', ['-c', `printf '%s' ${escaped}`]).toString('utf8');
}

describe('shellEscapeArg', () => {
  const dangerousValues = [
    { name: 'single quote', value: `it's a test` },
    { name: 'double quote', value: `say "hello"` },
    { name: 'backtick command substitution', value: 'echo `whoami`' },
    { name: '$() command substitution', value: 'echo $(whoami)' },
    { name: 'semicolon command chaining', value: 'a; rm -rf /tmp/should-not-run; b' },
    { name: 'pipe', value: 'a | rm -rf /tmp/should-not-run' },
    { name: 'ampersand background', value: 'a & rm -rf /tmp/should-not-run' },
    { name: 'newline', value: 'line one\nline two' },
    { name: 'variable expansion', value: '$HOME and $USER' },
    { name: 'backslash', value: 'C:\\Users\\test\\path' },
    { name: 'glob characters', value: '*.txt ? [abc]' },
    { name: 'empty string', value: '' },
    { name: 'only single quotes', value: `'''` },
    { name: 'Persian text', value: 'سلام دنیا؛ این یک تست است' },
    {
      name: 'Persian text mixed with shell metacharacters',
      value: `متن فارسی با "نقل قول" و 'تک‌کوت' و $(دستور) و \`بک‌تیک\``,
    },
  ];

  for (const { name, value } of dangerousValues) {
    it(`round-trips safely through bash: ${name}`, () => {
      expect(roundTripThroughBash(value)).toBe(value);
    });
  }

  it('never lets a command substitution payload execute', () => {
    const payload = '$(echo INJECTED_MARKER)';
    const out = roundTripThroughBash(payload);
    // If escaping failed, bash would have executed the substitution and
    // `out` would be just "INJECTED_MARKER". A safe escape leaves the
    // literal, unexecuted text intact.
    expect(out).toBe(payload);
    expect(out).not.toBe('INJECTED_MARKER');
  });

  it('never lets a semicolon terminate the argument and start a new command', () => {
    const marker = `/tmp/wp-cli-escape-test-${process.pid}-${Date.now()}`;
    const payload = `foo'; touch ${marker}; echo '`;
    roundTripThroughBash(payload);
    expect(() => execFileSync('test', ['-e', marker])).toThrow();
  });
});
