import { describe, expect, it } from 'vitest';
import type { CommandResult, CommandRunner } from '../runner';
import { updateElementorData } from './update-elementor-data';
import type { ElementorNode } from './types';

/**
 * Stands in for the real WordPress database: parses the exact shape of
 * command updateElementorData() builds and stores whatever raw string
 * would have landed in wp_postmeta.meta_value — the same thing
 * `wp db query "SELECT LEFT(meta_value, 60) FROM wp_postmeta ..."` from the
 * source project's README checks by hand.
 */
function fakeWpDatabaseRunner() {
  const postMeta = new Map<number, string>();
  const commands: string[] = [];
  const runner: CommandRunner = {
    async run(command: string): Promise<CommandResult> {
      commands.push(command);
      // base64's alphabet never contains a single quote, so the shell
      // escaping around it is always a plain 'wrap', never split-and-rejoin.
      const match = command.match(
        /^echo '([A-Za-z0-9+/=]+)' \| base64 --decode \| wp post meta update (\d+) _elementor_data$/,
      );
      if (!match) {
        return { stdout: '', stderr: `unrecognized command: ${command}`, exitCode: 1 };
      }
      const [, base64, postIdRaw] = match;
      const decoded = Buffer.from(base64, 'base64').toString('utf8');
      postMeta.set(Number(postIdRaw), decoded);
      return { stdout: '', stderr: '', exitCode: 0 };
    },
  };
  return { runner, postMeta, commands };
}

const sampleTree: ElementorNode[] = [
  {
    id: '1f21f34',
    elType: 'container',
    elements: [
      { id: '7768301', elType: 'widget', widgetType: 'wd_title', settings: { title: 'خدمات ما' } },
    ],
  },
];

describe('updateElementorData', () => {
  it('never passes --format=json', async () => {
    const { runner, commands } = fakeWpDatabaseRunner();
    await updateElementorData(runner, 7, sampleTree);
    expect(commands[0]).not.toContain('--format=json');
    expect(commands[0]).not.toContain('--format');
  });

  it('stores a raw JSON string starting with "[{", not a PHP-serialized array', async () => {
    const { runner, postMeta } = fakeWpDatabaseRunner();
    await updateElementorData(runner, 7, sampleTree);
    const stored = postMeta.get(7);
    expect(stored).toBeDefined();
    // This is exactly the regression the trap describes: --format=json makes
    // wp-cli hand update_post_meta() a PHP array, which WordPress then
    // serialize()s — producing "a:1:{..." instead of the raw JSON string
    // Elementor expects.
    expect(stored!.startsWith('[{')).toBe(true);
    expect(stored!.startsWith('a:')).toBe(false);
  });

  it('the stored value decodes back to an equivalent tree', async () => {
    const { runner, postMeta } = fakeWpDatabaseRunner();
    await updateElementorData(runner, 7, sampleTree);
    expect(JSON.parse(postMeta.get(7)!)).toEqual(sampleTree);
  });

  it('preserves Persian text through the base64/shell round trip', async () => {
    const persianTree: ElementorNode[] = [
      { id: 'a1b2c3d', elType: 'widget', widgetType: 'wd_text_block', settings: { text: 'گروه مالی آرکا؛ معمار نظم مالی' } },
    ];
    const { runner, postMeta } = fakeWpDatabaseRunner();
    await updateElementorData(runner, 29184, persianTree);
    const stored = postMeta.get(29184)!;
    expect(stored).toContain('گروه مالی آرکا؛ معمار نظم مالی');
    expect(JSON.parse(stored)).toEqual(persianTree);
  });
});
