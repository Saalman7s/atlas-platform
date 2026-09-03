import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';
import { encodeElementorData } from './encode';
import type { ElementorNode } from './types';

/**
 * `wp post meta update <id> _elementor_data --format=json < file.json` makes
 * wp-cli decode the input into a PHP array before calling
 * update_post_meta(), so WordPress stores it PHP-serialized (`a:4:{...}`)
 * instead of Elementor's expected raw JSON string (`[{"id":...`). The site
 * still renders (Elementor tolerates both), but every other tool that reads
 * `_elementor_data` as JSON (export, grep, Duplicator) breaks.
 *
 * The fix: never pass `--format=json` for this key. The JSON string is
 * base64-encoded and piped through `base64 --decode` on the remote host so
 * it reaches `wp post meta update` as raw, unparsed stdin — wp-cli then
 * stores exactly the bytes it received.
 */
export async function updateElementorData(
  runner: CommandRunner,
  postId: number,
  data: ElementorNode[],
): Promise<CommandResult> {
  const json = encodeElementorData(data);
  const base64 = Buffer.from(json, 'utf8').toString('base64');
  const command =
    `echo ${shellEscapeArg(base64)} | base64 --decode | ` +
    `wp post meta update ${Number(postId)} _elementor_data`;
  return runner.run(command);
}
