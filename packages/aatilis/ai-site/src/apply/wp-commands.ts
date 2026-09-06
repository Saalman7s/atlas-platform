import { shellEscapeArg, type CommandResult, type CommandRunner } from '@aatilis/wp-cli';

/**
 * WoodMart-specific WP-CLI invocations that don't fit @aatilis/wp-cli's
 * generic command builders (commands/option.ts always stores a plain
 * string value). Two WoodMart options — `whb_header_<ID>` and
 * `xts-woodmart-options` — are PHP arrays, not strings, unlike
 * `_elementor_data` (always a raw JSON string). This module owns that
 * WoodMart-specific knowledge (same boundary as elementor-adapter.ts), not
 * @aatilis/wp-cli, which stays theme-agnostic.
 *
 * Knowledge source: /home/saeed/projects/wp-builder/packages/library/
 * woodmart-base-config/README.md ("چیزی که export بومی نمی‌گیرد: هدر و فوتر").
 */

/**
 * Updates a WordPress option to a PHP array/object, via `wp option update
 * --format=json`. This is the mirror image of @aatilis/wp-cli's
 * updateElementorData: THERE `--format=json` is forbidden (Elementor wants
 * a raw JSON string); HERE it's required (WoodMart's header-builder and
 * theme-settings options are stored as PHP arrays, so wp-cli must decode
 * the JSON we send before calling update_option(), letting WordPress
 * serialize() it). Value is still base64-piped (not passed as a shell arg)
 * so no size/quoting limits apply and no dynamic content ever touches shell
 * parsing directly.
 */
export async function updateJsonOption(
  runner: CommandRunner,
  optionName: string,
  value: unknown,
): Promise<CommandResult> {
  const json = JSON.stringify(value);
  const base64 = Buffer.from(json, 'utf8').toString('base64');
  const command =
    `echo ${shellEscapeArg(base64)} | base64 --decode | ` +
    `wp option update ${shellEscapeArg(optionName)} --format=json`;
  return runner.run(command);
}

/**
 * Plain string postmeta update — for the two Elementor flags every builder
 * post needs (`_elementor_edit_mode`, and `_elementor_template_type` on
 * pages only), confirmed necessary in wp-builder/packages/library/README.md's
 * own tested `wp eval` sequence. Not Elementor-tree-shaped like
 * `_elementor_data`, so @aatilis/wp-cli's `updateElementorData` doesn't
 * apply here; this is a plain value, safe as a normal shell-escaped arg
 * (no base64 piping needed).
 */
export async function updatePostMeta(
  runner: CommandRunner,
  postId: number,
  metaKey: string,
  metaValue: string,
): Promise<CommandResult> {
  return runner.run(
    `wp post meta update ${Number(postId)} ${shellEscapeArg(metaKey)} ${shellEscapeArg(metaValue)}`,
  );
}

/**
 * Standard WordPress mod_rewrite block — the exact content `wp rewrite
 * flush --hard` is supposed to write to `.htaccess` itself. Confirmed live
 * on the aaPanel laptop target that it doesn't: WP-CLI printed "Regenerating
 * a .htaccess file requires special configuration" and left `.htaccess`
 * empty, even though the Apache vhost already has `AllowOverride All` —
 * every pretty-permalink URL (`/about/`, `/services/`, ...) 404'd at the
 * webserver level (never reached PHP) until this was written by hand. This
 * exact block is 100% static — never influenced by SiteSpec/model input —
 * so writing it directly is not the "model generates a shell command" risk
 * the platform's security rule guards against.
 */
const WORDPRESS_HTACCESS_BLOCK = `# BEGIN WordPress
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
RewriteBase /
RewriteRule ^index\\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
</IfModule>
# END WordPress
`;

export async function ensureWordPressHtaccess(runner: CommandRunner): Promise<CommandResult> {
  const base64 = Buffer.from(WORDPRESS_HTACCESS_BLOCK, 'utf8').toString('base64');
  return runner.run(`echo ${shellEscapeArg(base64)} | base64 --decode > .htaccess`);
}

/**
 * Elementor's own WP-CLI subcommand to purge its per-post CSS cache after
 * content changes — confirmed necessary in the source project
 * (wp-builder/packages/library/README.md) after writing `_elementor_data`
 * directly to postmeta (bypassing the editor, which normally triggers this
 * itself on save).
 */
export async function elementorFlushCss(runner: CommandRunner): Promise<CommandResult> {
  return runner.run('wp elementor flush-css');
}

/**
 * `wp theme/plugin is-installed <slug>` exits 0 if already present — makes
 * theme/plugin install idempotent across retries. Confirmed necessary live:
 * a retried build's `wp theme install` failed outright ("پوشهٔ هدف از قبل
 * موجود است") because the target directory already existed from the
 * previous run; wp-cli's `install` has no find-or-skip mode of its own
 * (wp-builder/provision.sh worked around the same gap with `--force`, but
 * skip-if-present is cheaper — no need to re-extract an unchanged zip).
 */
export async function isThemeInstalled(runner: CommandRunner, slug: string): Promise<boolean> {
  const res = await runner.run(`wp theme is-installed ${shellEscapeArg(slug)}`);
  return res.exitCode === 0;
}

export async function isPluginInstalled(runner: CommandRunner, slug: string): Promise<boolean> {
  const res = await runner.run(`wp plugin is-installed ${shellEscapeArg(slug)}`);
  return res.exitCode === 0;
}

/**
 * Finds an existing post by its exact slug (`post_name`) — makes
 * site-builder.ts's page/cms_block creation idempotent across retries.
 * Confirmed necessary live: a retried build without this duplicated every
 * page (`about-2`, `about-3`, ...) and every nav menu item, because WP-CLI's
 * `post create` always creates a new post; `wp post create` has no
 * find-or-create mode of its own.
 */
export async function findPostIdBySlug(
  runner: CommandRunner,
  postType: string,
  slug: string,
): Promise<number | null> {
  const res = await runner.run(
    `wp post list --post_type=${shellEscapeArg(postType)} --name=${shellEscapeArg(slug)} --field=ID --format=ids`,
  );
  if (res.exitCode !== 0) return null;
  const id = Number.parseInt(res.stdout.trim(), 10);
  return Number.isFinite(id) ? id : null;
}

/** Finds an existing nav menu by its exact title. WP-CLI's `menu create` has no find-or-create mode either. */
export async function findMenuIdByName(runner: CommandRunner, name: string): Promise<number | null> {
  const res = await runner.run('wp menu list --fields=term_id,name --format=json');
  if (res.exitCode !== 0) return null;
  try {
    const menus = JSON.parse(res.stdout) as Array<{ term_id: number | string; name: string }>;
    const found = menus.find((m) => m.name === name);
    return found ? Number(found.term_id) : null;
  } catch {
    return null;
  }
}

/** Removes every item from an existing menu before re-adding them — avoids doubled nav items on a retried build. */
export async function clearMenuItems(runner: CommandRunner, menuName: string): Promise<void> {
  const res = await runner.run(`wp menu item list ${shellEscapeArg(menuName)} --fields=db_id --format=ids`);
  if (res.exitCode !== 0 || !res.stdout.trim()) return;
  for (const id of res.stdout.trim().split(/\s+/)) {
    await runner.run(`wp menu item delete ${Number(id)}`);
  }
}
