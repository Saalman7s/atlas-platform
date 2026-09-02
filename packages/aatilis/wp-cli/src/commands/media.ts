import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export interface WpMediaImportArgs {
  /** path to the file, already staged on the remote host */
  file: string;
  title?: string;
  altText?: string;
  /** attach the imported media to this post */
  postId?: number;
  porcelain?: boolean;
}

export async function wpMediaImport(
  runner: CommandRunner,
  args: WpMediaImportArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'media', 'import', shellEscapeArg(args.file)];
  if (args.title !== undefined) parts.push(`--title=${shellEscapeArg(args.title)}`);
  if (args.altText !== undefined) parts.push(`--alt=${shellEscapeArg(args.altText)}`);
  if (args.postId !== undefined) parts.push(`--post_id=${Number(args.postId)}`);
  if (args.porcelain) parts.push('--porcelain');
  return runner.run(parts.join(' '));
}
