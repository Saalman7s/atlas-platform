import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';

export interface WpOptionUpdateArgs {
  optionName: string;
  value: string;
  autoload?: 'yes' | 'no';
}

export async function wpOptionUpdate(
  runner: CommandRunner,
  args: WpOptionUpdateArgs,
): Promise<CommandResult> {
  const parts = ['wp', 'option', 'update', shellEscapeArg(args.optionName), shellEscapeArg(args.value)];
  if (args.autoload !== undefined) parts.push(`--autoload=${shellEscapeArg(args.autoload)}`);
  return runner.run(parts.join(' '));
}
