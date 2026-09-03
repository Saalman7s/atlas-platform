import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export interface WpThemeInstallArgs {
  /** slug (repo theme) or a path/URL to a zip already staged on the remote host */
  theme: string;
  activate?: boolean;
}

export async function wpThemeInstall(
  runner: CommandRunner,
  args: WpThemeInstallArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'theme', 'install', shellEscapeArg(args.theme)];
  if (args.activate) parts.push('--activate');
  return runner.run(parts.join(' '));
}

export async function wpThemeActivate(runner: CommandRunner, theme: string): Promise<CommandResult> {
  return runner.run(`wp theme activate ${shellEscapeArg(theme)}`);
}
