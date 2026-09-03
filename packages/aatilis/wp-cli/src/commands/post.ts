import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export interface WpPostCreateArgs {
  postType: string;
  postStatus: 'publish' | 'draft' | 'private' | 'pending';
  postTitle: string;
  /** slug */
  postName?: string;
  postContent?: string;
  /** if true, wp-cli prints only the new post ID on success */
  porcelain?: boolean;
}

export async function wpPostCreate(
  runner: CommandRunner,
  args: WpPostCreateArgs,
): Promise<CommandResult> {
  const parts = [
    'wp',
    'post',
    'create',
    `--post_type=${shellEscapeArg(args.postType)}`,
    `--post_status=${shellEscapeArg(args.postStatus)}`,
    `--post_title=${shellEscapeArg(args.postTitle)}`,
  ];
  if (args.postName !== undefined) parts.push(`--post_name=${shellEscapeArg(args.postName)}`);
  if (args.postContent !== undefined) parts.push(`--post_content=${shellEscapeArg(args.postContent)}`);
  if (args.porcelain) parts.push('--porcelain');
  return runner.run(parts.join(' '));
}

export interface WpPostUpdateArgs {
  postId: number;
  postTitle?: string;
  postContent?: string;
  postStatus?: 'publish' | 'draft' | 'private' | 'pending';
  postName?: string;
}

export async function wpPostUpdate(
  runner: CommandRunner,
  args: WpPostUpdateArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'post', 'update', String(Number(args.postId))];
  if (args.postTitle !== undefined) parts.push(`--post_title=${shellEscapeArg(args.postTitle)}`);
  if (args.postContent !== undefined) parts.push(`--post_content=${shellEscapeArg(args.postContent)}`);
  if (args.postStatus !== undefined) parts.push(`--post_status=${shellEscapeArg(args.postStatus)}`);
  if (args.postName !== undefined) parts.push(`--post_name=${shellEscapeArg(args.postName)}`);
  return runner.run(parts.join(' '));
}
