/**
 * Connects @aatilis/wp-cli's CommandRunner interface to this app's existing
 * SSH plumbing (lib/ssh-client.ts, lib/site-provision.ts) — the "connection
 * point" docs/aatilis-panel/plans/AI_SITE_BUILDER.md's card calls for:
 * @aatilis/wp-cli deliberately never touches SSH itself.
 */
import type { CommandRunner, CommandRunnerOptions } from '@aatilis/wp-cli';
import { shellEscapeArg } from '@aatilis/wp-cli';
import { executeSSHCommand } from '@/lib/ssh-client';
import { getSshConfig } from '@/lib/site-provision';

/**
 * WordPress files on a provisioned site are owned by `www` (AAT-02 bug #8 —
 * the SSH user is root); wp-cli must run as that owner too, or anything it
 * writes to disk (theme/plugin installs, media imports) ends up
 * root-owned inside a www-owned tree. `cd <sitePath>` (rather than
 * `wp --path=`) lets wp-cli auto-detect the WordPress install exactly like a
 * human operator would, and works uniformly for every command shape
 * @aatilis/wp-cli emits — including piped ones like
 * `echo ... | base64 --decode | wp post meta update ...` where a `--path`
 * flag would have to be spliced into the middle of the pipeline.
 */
export function getWpCliRunner(sitePath: string, options?: CommandRunnerOptions): CommandRunner {
  const sshConfig = getSshConfig();
  return {
    async run(command, runOptions) {
      const inner = `cd ${shellEscapeArg(sitePath)} && ${command}`;
      const wrapped = `sudo -u www bash -c ${shellEscapeArg(inner)}`;
      return executeSSHCommand(sshConfig, wrapped, { ...options, ...runOptions });
    },
  };
}

/** Matches services/backup-service.ts's `sitePath` convention exactly. */
export function getSitePath(aaPanelSiteName: string): string {
  const wwwRoot = process.env.AAPANEL_WWWROOT ?? '/www/wwwroot';
  return `${wwwRoot}/${aaPanelSiteName}`;
}
