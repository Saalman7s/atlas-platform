import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export async function wpMenuCreate(runner: CommandRunner, menuName: string): Promise<CommandResult> {
  return runner.run(`wp menu create ${shellEscapeArg(menuName)}`);
}

export interface WpMenuItemAddPostArgs {
  menuName: string;
  postId: number;
  parentId?: number;
}

export async function wpMenuItemAddPost(
  runner: CommandRunner,
  args: WpMenuItemAddPostArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'menu', 'item', 'add-post', shellEscapeArg(args.menuName), String(Number(args.postId))];
  if (args.parentId !== undefined) parts.push(`--parent-id=${Number(args.parentId)}`);
  return runner.run(parts.join(' '));
}

export async function wpMenuItemDelete(runner: CommandRunner, itemId: number): Promise<CommandResult> {
  return runner.run(`wp menu item delete ${Number(itemId)}`);
}

export interface WpMenuLocationAssignArgs {
  menuName: string;
  location: string;
}

export async function wpMenuLocationAssign(
  runner: CommandRunner,
  args: WpMenuLocationAssignArgs,
): Promise<CommandResult> {
  return runner.run(
    `wp menu location assign ${shellEscapeArg(args.menuName)} ${shellEscapeArg(args.location)}`,
  );
}
