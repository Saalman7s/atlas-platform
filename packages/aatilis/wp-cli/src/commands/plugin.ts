import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export interface WpPluginInstallArgs {
  /** slug (repo plugin) or a path/URL to a zip already staged on the remote host */
  plugin: string;
  activate?: boolean;
}

export async function wpPluginInstall(
  runner: CommandRunner,
  args: WpPluginInstallArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'plugin', 'install', shellEscapeArg(args.plugin)];
  if (args.activate) parts.push('--activate');
  return runner.run(parts.join(' '));
}

export async function wpPluginActivate(runner: CommandRunner, plugin: string): Promise<CommandResult> {
  return runner.run(`wp plugin activate ${shellEscapeArg(plugin)}`);
}
