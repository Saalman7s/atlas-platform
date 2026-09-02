/**
 * Result shape mirrors apps/aatilis-panel/lib/ssh-client.ts SSHCommandResult,
 * so the panel's executeSSHCommand can be adapted to this interface with a
 * thin wrapper instead of a rewrite.
 */
export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface CommandRunnerOptions {
  timeout?: number;
}

/**
 * Injected by the caller (the panel) — this package never opens an SSH
 * connection itself. The panel adapts its existing executeSSHCommand by
 * partially applying the SSH connection config:
 *
 *   const runner: CommandRunner = {
 *     run: (command, options) => executeSSHCommand(sshConfig, command, options),
 *   };
 */
export interface CommandRunner {
  run(command: string, options?: CommandRunnerOptions): Promise<CommandResult>;
}
