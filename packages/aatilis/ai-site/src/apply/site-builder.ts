import {
  wpThemeInstall,
  wpThemeActivate,
  wpPluginInstall,
  wpPluginActivate,
  wpPostCreate,
  wpOptionUpdate,
  wpMenuCreate,
  wpMenuItemAddPost,
  wpMenuLocationAssign,
  updateElementorData,
  type CommandRunner,
} from '@aatilis/wp-cli';

import type { SiteTemplateManifest } from '../templates/arka-corporate/manifest';
import type { AppliedSite } from './elementor-adapter';
import type { SiteSpec } from '../spec/schema';
import {
  updateJsonOption,
  updatePostMeta,
  elementorFlushCss,
  ensureWordPressHtaccess,
  isThemeInstalled,
  isPluginInstalled,
  findPostIdBySlug,
  findMenuIdByName,
  clearMenuItems,
} from './wp-commands';

/**
 * Phase 2 "live applier" (docs/aatilis-panel/plans/AI_SITE_BUILDER.md §9/§10):
 * takes the already-`applyTemplate()`-resolved page/site trees and pushes
 * them onto a real WordPress+WoodMart+Elementor site over the allowlisted
 * @aatilis/wp-cli command builders, via a caller-supplied `CommandRunner`
 * (the panel adapts its existing `executeSSHCommand` — see runner.ts).
 *
 * Two-phase problem this function exists to solve: `applyTemplate()` runs
 * entirely offline against static template JSON and can't know WordPress
 * post IDs that don't exist yet. Two theme-settings fields
 * (`footer_html_block`, `popup_html_block`) hardcode the *source* site's
 * post IDs for its footer/popup `cms_block` posts — on a fresh site those
 * posts get fresh auto-generated IDs, so this function creates them FIRST
 * and patches theme-settings with the real IDs before writing that option.
 * The header option name (`whb_header_<ID>`) needs no such patching: it's
 * an arbitrary but fixed *option key*, not something WordPress allocates
 * per-install, so the template's `headerOptionName` is reused verbatim
 * (manifest.ts).
 */

export interface AppliedStep {
  step: string;
  status: 'ok' | 'failed';
  detail?: string;
  at: string;
}

/**
 * Resolves an installable path/URL for a commercial (non-wp.org) theme or
 * plugin slug. TODO(AI_SITE_BUILDER.md §6, WP_LOCALIZATION.md §7.4): should
 * eventually be backed by `updates.uzify.ir`, once the parallel session
 * documents that channel's protocol — this is the connection point.
 */
export interface CommercialAssetSource {
  resolve(slug: string): Promise<string | null>;
}

/** Default: nothing is wired yet. Every commercial asset install fails loudly instead of silently no-op'ing. */
export function unresolvedCommercialAssetSource(): CommercialAssetSource {
  return {
    async resolve() {
      return null;
    },
  };
}

/**
 * Stopgap for manual testing before `updates.uzify.ir` is wired: looks for
 * `<slug>.zip` already staged at a conventional path on the target host
 * (mirrors wp-builder/provision.sh's old `premium/<file>.zip` convention).
 * Caller is responsible for actually staging the file there first (e.g. via
 * SFTP) — this only returns the path wp-cli should install from.
 *
 * Default is `/www/premium`, NOT `/root/premium`: wp-cli runs as the `www`
 * user (getWpCliRunner's `sudo -u www`), and `/root` is mode 550 — `www` has
 * no traverse permission into it at all, so a file placed there is
 * unreadable regardless of the file's own permissions. Confirmed live on the
 * aaPanel laptop test target: `wp theme install /root/premium/x.zip` failed
 * with a misleading "Invalid slug provided" (wp-cli falls back to treating
 * an unreadable path as a slug, not a clear permission error). `/www` is
 * root:root 755 — traversable by everyone, matching aaPanel's own
 * wwwroot-adjacent layout.
 */
export function stagedZipAssetSource(remoteDir = '/www/premium'): CommercialAssetSource {
  return {
    async resolve(slug) {
      return `${remoteDir}/${slug}.zip`;
    },
  };
}

/** wp.org-hosted, no commercial source needed. */
const FREE_WP_ORG_SLUGS = new Set(['elementor']);

export interface BuildSiteOptions {
  commercialAssetSource?: CommercialAssetSource;
}

export interface BuildSiteResult {
  steps: AppliedStep[];
  /** Page key -> created WP post ID, plus the synthetic keys `__footer`/`__popup`. */
  postIds: Record<string, number>;
  ok: boolean;
}

function parsePorcelainId(stdout: string): number {
  const id = Number.parseInt(stdout.trim(), 10);
  if (!Number.isFinite(id)) throw new Error(`expected a numeric post ID from --porcelain, got: ${stdout.slice(0, 200)}`);
  return id;
}

export async function buildSite(
  runner: CommandRunner,
  manifest: SiteTemplateManifest,
  applied: AppliedSite,
  spec: SiteSpec,
  options: BuildSiteOptions = {},
): Promise<BuildSiteResult> {
  const assetSource = options.commercialAssetSource ?? unresolvedCommercialAssetSource();
  const steps: AppliedStep[] = [];
  const postIds: Record<string, number> = {};

  const record = async (step: string, fn: () => Promise<void>): Promise<void> => {
    try {
      await fn();
      steps.push({ step, status: 'ok', at: new Date().toISOString() });
    } catch (err) {
      steps.push({
        step,
        status: 'failed',
        detail: err instanceof Error ? err.message : String(err),
        at: new Date().toISOString(),
      });
    }
  };

  const resolveInstallSource = async (slug: string): Promise<string> => {
    if (FREE_WP_ORG_SLUGS.has(slug)) return slug;
    const source = await assetSource.resolve(slug);
    if (!source) {
      throw new Error(
        `commercial asset "${slug}" source not wired — see AI_SITE_BUILDER.md §6 / WP_LOCALIZATION.md §7.4 (updates.uzify.ir). TODO, not yet connected.`,
      );
    }
    return source;
  };

  // ── 1) permalinks — internal links baked into the template are clean paths ("/about/") ──
  await record('prep:permalink-structure', async () => {
    const res = await wpOptionUpdate(runner, { optionName: 'permalink_structure', value: '/%postname%/' });
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    const flush = await runner.run('wp rewrite flush --hard');
    if (flush.exitCode !== 0) throw new Error(flush.stderr || flush.stdout);
    // `wp rewrite flush --hard` alone isn't enough — see ensureWordPressHtaccess's doc comment.
    const htaccess = await ensureWordPressHtaccess(runner);
    if (htaccess.exitCode !== 0) throw new Error(htaccess.stderr || htaccess.stdout);
  });

  // ── 2) theme: parent (installed only) + the actually-activated theme/child ──
  if (manifest.parentThemeSlug) {
    await record(`theme:install:${manifest.parentThemeSlug}`, async () => {
      if (await isThemeInstalled(runner, manifest.parentThemeSlug!)) return;
      const source = await resolveInstallSource(manifest.parentThemeSlug!);
      const res = await wpThemeInstall(runner, { theme: source });
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
  }
  await record(`theme:install:${manifest.themeSlug}`, async () => {
    if (await isThemeInstalled(runner, manifest.themeSlug)) return;
    const source = await resolveInstallSource(manifest.themeSlug);
    const res = await wpThemeInstall(runner, { theme: source });
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });
  await record(`theme:activate:${manifest.themeSlug}`, async () => {
    const res = await wpThemeActivate(runner, manifest.themeSlug);
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });

  // ── 3) plugins ──
  for (const pluginSlug of manifest.requiredPlugins) {
    await record(`plugin:install:${pluginSlug}`, async () => {
      if (await isPluginInstalled(runner, pluginSlug)) return;
      const source = await resolveInstallSource(pluginSlug);
      const res = await wpPluginInstall(runner, { plugin: source });
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
    await record(`plugin:activate:${pluginSlug}`, async () => {
      const res = await wpPluginActivate(runner, pluginSlug);
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
  }

  // ── 4) pages (post_type=page, Elementor content in _elementor_data) ──
  // Find-or-create by slug: confirmed live that a retried build without this
  // duplicates every page (WordPress auto-suffixes the slug — "about-2",
  // "about-3", ...) and therefore every nav menu item pointing at it.
  for (const { key } of manifest.pages) {
    const tree = applied.pages[key];
    if (!tree) {
      steps.push({ step: `page:${key}`, status: 'failed', detail: 'no applied content for this page key', at: new Date().toISOString() });
      continue;
    }
    await record(`page:create:${key}`, async () => {
      const existingId = await findPostIdBySlug(runner, 'page', key);
      if (existingId !== null) {
        postIds[key] = existingId;
        return;
      }
      const res = await wpPostCreate(runner, {
        postType: 'page',
        postStatus: 'publish',
        postTitle: spec.pages[key]?.title ?? key,
        postName: key,
        porcelain: true,
      });
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
      postIds[key] = parsePorcelainId(res.stdout);
    });
    if (postIds[key] === undefined) continue; // creation failed — nothing to attach content to
    await record(`page:elementor-data:${key}`, async () => {
      const res = await updateElementorData(runner, postIds[key], tree);
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
    await record(`page:elementor-flags:${key}`, async () => {
      const r1 = await updatePostMeta(runner, postIds[key], '_elementor_edit_mode', 'builder');
      if (r1.exitCode !== 0) throw new Error(r1.stderr || r1.stdout);
      const r2 = await updatePostMeta(runner, postIds[key], '_elementor_template_type', 'wp-page');
      if (r2.exitCode !== 0) throw new Error(r2.stderr || r2.stdout);
    });
  }

  // ── 5) footer + popup (post_type=cms_block, same Elementor mechanism as pages) ──
  // Explicit `postName` (not just title) so these are find-or-create-able by
  // slug too — same retry-duplication risk as pages (step 4).
  const createCmsBlock = async (name: '__footer' | '__popup', slug: string, title: string, tree: (typeof applied)['footer']) => {
    await record(`cms-block:create:${name}`, async () => {
      const existingId = await findPostIdBySlug(runner, 'cms_block', slug);
      if (existingId !== null) {
        postIds[name] = existingId;
        return;
      }
      const res = await wpPostCreate(runner, { postType: 'cms_block', postStatus: 'publish', postTitle: title, postName: slug, porcelain: true });
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
      postIds[name] = parsePorcelainId(res.stdout);
    });
    if (postIds[name] === undefined) return;
    await record(`cms-block:elementor-data:${name}`, async () => {
      const res = await updateElementorData(runner, postIds[name], tree);
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
    await record(`cms-block:elementor-flags:${name}`, async () => {
      const res = await updatePostMeta(runner, postIds[name], '_elementor_edit_mode', 'builder');
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
  };
  await createCmsBlock('__footer', 'site-footer', 'Footer', applied.footer);
  await createCmsBlock('__popup', 'site-popup', 'Welcome Popup', applied.popup);

  // ── 6) header option (whb_header_<ID> — PHP array, not a post) ──
  await record('option:header', async () => {
    const res = await updateJsonOption(runner, manifest.headerOptionName, applied.header);
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });

  // ── 7) theme settings — patched with the *real* footer/popup post IDs (see file header comment) ──
  await record('option:theme-settings', async () => {
    const themeSettings = applied.themeSettings as Record<string, unknown>;
    const patched: Record<string, unknown> = { ...themeSettings };
    if (postIds.__footer !== undefined && 'footer_html_block' in themeSettings) {
      patched.footer_html_block = String(postIds.__footer);
    }
    if (postIds.__popup !== undefined && 'popup_html_block' in themeSettings) {
      patched.popup_html_block = postIds.__popup;
    }
    const res = await updateJsonOption(runner, 'xts-woodmart-options', patched);
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });

  // ── 8) front page ──
  if (postIds.home !== undefined) {
    await record('option:front-page', async () => {
      const r1 = await wpOptionUpdate(runner, { optionName: 'show_on_front', value: 'page' });
      if (r1.exitCode !== 0) throw new Error(r1.stderr || r1.stdout);
      const r2 = await wpOptionUpdate(runner, { optionName: 'page_on_front', value: String(postIds.home) });
      if (r2.exitCode !== 0) throw new Error(r2.stderr || r2.stdout);
    });
  }

  // ── 9) nav menu ──
  // Find-or-create by title, then always clear+rebuild items: a retried
  // build otherwise doubles every nav item (confirmed live), since
  // `wp menu item add-post` has no "already there" check of its own.
  await record('menu:create', async () => {
    const existingId = await findMenuIdByName(runner, manifest.mainMenuTitle);
    if (existingId !== null) {
      await clearMenuItems(runner, manifest.mainMenuTitle);
      return;
    }
    const res = await wpMenuCreate(runner, manifest.mainMenuTitle);
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });
  for (const key of manifest.navPageKeys) {
    if (postIds[key] === undefined) continue;
    await record(`menu:item:${key}`, async () => {
      const res = await wpMenuItemAddPost(runner, { menuName: manifest.mainMenuTitle, postId: postIds[key] });
      if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
    });
  }
  await record('menu:location-assign', async () => {
    const res = await wpMenuLocationAssign(runner, { menuName: manifest.mainMenuTitle, location: 'main-menu' });
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });

  // ── 10) cache ──
  await record('cache:elementor-flush-css', async () => {
    const res = await elementorFlushCss(runner);
    if (res.exitCode !== 0) throw new Error(res.stderr || res.stdout);
  });

  return { steps, postIds, ok: steps.every((s) => s.status === 'ok') };
}
