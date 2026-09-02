import { describe, expect, it } from 'vitest';
import type { CommandResult, CommandRunner } from '../runner';
import { shellEscapeArg } from '../escape';
import {
  wpMediaImport,
  wpMenuCreate,
  wpMenuItemAddPost,
  wpMenuItemDelete,
  wpMenuLocationAssign,
  wpOptionUpdate,
  wpPluginActivate,
  wpPluginInstall,
  wpPostCreate,
  wpPostUpdate,
  wpThemeActivate,
  wpThemeInstall,
} from './index';

function capturingRunner() {
  const commands: string[] = [];
  const runner: CommandRunner = {
    async run(command: string): Promise<CommandResult> {
      commands.push(command);
      return { stdout: '', stderr: '', exitCode: 0 };
    },
  };
  return { runner, commands };
}

// A payload that would break out of an unescaped shell interpolation and
// run an attacker-controlled command. Every allowlisted function below must
// route it through shellEscapeArg rather than splicing it in raw — proven
// here by checking the command contains the *escaped* form of the payload
// (shellEscapeArg's own correctness against real bash is covered
// separately and exhaustively in ../escape.test.ts).
const INJECTION_PAYLOAD = `x'; touch /tmp/pwned; echo '`;
const escapedPayload = shellEscapeArg(INJECTION_PAYLOAD);

describe('allowlisted wp-cli commands', () => {
  it('wp post create builds a fixed-shape command with every value escaped', async () => {
    const { runner, commands } = capturingRunner();
    await wpPostCreate(runner, {
      postType: 'page',
      postStatus: 'publish',
      postTitle: INJECTION_PAYLOAD,
      postName: 'about',
      postContent: INJECTION_PAYLOAD,
    });
    expect(commands[0]).toBe(
      `wp post create --post_type='page' --post_status='publish' ` +
        `--post_title=${escapedPayload} --post_name='about' --post_content=${escapedPayload}`,
    );
  });

  it('wp post update escapes title/content and coerces the id to a number', async () => {
    const { runner, commands } = capturingRunner();
    await wpPostUpdate(runner, { postId: 42, postTitle: INJECTION_PAYLOAD });
    expect(commands[0]).toBe(`wp post update 42 --post_title=${escapedPayload}`);
  });

  it('wp option update escapes both name and value', async () => {
    const { runner, commands } = capturingRunner();
    await wpOptionUpdate(runner, { optionName: 'blogname', value: INJECTION_PAYLOAD });
    expect(commands[0]).toBe(`wp option update 'blogname' ${escapedPayload}`);
  });

  it('wp menu commands escape names and coerce ids', async () => {
    const { runner, commands } = capturingRunner();
    await wpMenuCreate(runner, INJECTION_PAYLOAD);
    await wpMenuItemAddPost(runner, { menuName: 'منوی اصلی', postId: 7, parentId: 3 });
    await wpMenuItemDelete(runner, 9);
    await wpMenuLocationAssign(runner, { menuName: 'منوی اصلی', location: INJECTION_PAYLOAD });

    expect(commands[0]).toBe(`wp menu create ${escapedPayload}`);
    expect(commands[1]).toBe(`wp menu item add-post 'منوی اصلی' 7 --parent-id=3`);
    expect(commands[2]).toBe('wp menu item delete 9');
    expect(commands[3]).toBe(`wp menu location assign 'منوی اصلی' ${escapedPayload}`);
  });

  it('wp theme install/activate escape the slug/path', async () => {
    const { runner, commands } = capturingRunner();
    await wpThemeInstall(runner, { theme: INJECTION_PAYLOAD, activate: true });
    await wpThemeActivate(runner, 'woodmart');
    expect(commands[0]).toBe(`wp theme install ${escapedPayload} --activate`);
    expect(commands[1]).toBe("wp theme activate 'woodmart'");
  });

  it('wp plugin install/activate escape the slug/path', async () => {
    const { runner, commands } = capturingRunner();
    await wpPluginInstall(runner, { plugin: INJECTION_PAYLOAD, activate: true });
    await wpPluginActivate(runner, 'elementor');
    expect(commands[0]).toBe(`wp plugin install ${escapedPayload} --activate`);
    expect(commands[1]).toBe("wp plugin activate 'elementor'");
  });

  it('wp media import escapes file path, title and alt text', async () => {
    const { runner, commands } = capturingRunner();
    await wpMediaImport(runner, {
      file: INJECTION_PAYLOAD,
      title: 'لوگو',
      altText: INJECTION_PAYLOAD,
      postId: 5,
    });
    expect(commands[0]).toBe(
      `wp media import ${escapedPayload} --title='لوگو' --alt=${escapedPayload} --post_id=5`,
    );
  });

  it('never lets the injection payload terminate the argument and run as a separate command', async () => {
    // Belt-and-suspenders over the exact-string checks above: run the
    // actual built command through bash with `wp` stubbed to a no-op, and
    // confirm the payload's embedded `touch` never executes.
    const { execFileSync } = await import('node:child_process');
    const { mkdtempSync, existsSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');

    const dir = mkdtempSync(join(tmpdir(), 'wp-cli-commands-test-'));
    const marker = join(dir, 'pwned');
    const payload = `x'; touch ${marker}; echo '`;
    const { runner, commands } = capturingRunner();
    await wpPostCreate(runner, { postType: 'page', postStatus: 'publish', postTitle: payload });

    try {
      execFileSync('bash', ['-c', `wp() { :; }; ${commands[0]}`]);
      expect(existsSync(marker)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
