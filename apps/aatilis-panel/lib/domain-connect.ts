/**
 * Custom domain → ArvanCloud CDN → WordPress site connection.
 *
 * Implements the state machine designed in docs/onboarding-uzify/architecture/
 * ARVANCLOUD_INTEGRATION.md:
 *
 *   NOT_CONNECTED → CDN_REGISTERED → CDN_ACTIVE → ORIGIN_CONFIGURED → LIVE
 *                                                                   ↘ FAILED
 *
 * This is a second, parallel path to the existing `*.uzify.ir` subdomain
 * provisioning (site-provision.ts) — for customers who own their own domain.
 *
 * Product decisions baked in here (see ARVANCLOUD_INTEGRATION.md "تصمیمات"):
 * - Every customer domain uses ArvanCloud's free base plan (plan_level: 0) —
 *   never a paid upgrade.
 * - `domain_type: "full"` always (customer's domain is their own root domain,
 *   not a subdomain we control) — "partial"/CNAME setup needs a paid plan.
 * - `cache_browser` is always "0s" (disabled) — WordPress sites rely on
 *   LiteSpeed's own browser cache instead, to avoid the two fighting.
 * - `cache_status` (edge cache) stays on (`query_string`).
 * - DDoS `protection_mode` defaults to `off` on first connect (frictionless
 *   default) — a customer/support can turn on cookie/JS challenge afterward
 *   from the panel; this was an open question in the design doc, resolved
 *   here in favor of no added friction for a brand-new domain.
 */

import prisma from '@/lib/prisma';
import * as arvan from '@/lib/arvancloud';
import { executeSSHCommand } from '@/lib/ssh-client';
import { getServerConfig } from '@/lib/server-config';
import { extractJson, WP_HELPER_SCRIPT } from '@/lib/site-provision';
import type { Domain } from '@prisma/aatilis-client';

const ORIGIN_IP = process.env.ARVANCLOUD_ORIGIN_IP ?? '193.151.145.132';

export class DomainConnectError extends Error {}

// ─── Step 1: start a connection ────────────────────────────────────────────

export interface StartConnectionResult {
  domain: string;
  nsRecords: string[];
  arvanDomainId: string;
}

/**
 * Registers `domainName` with ArvanCloud's CDN (or reuses an existing
 * registration under this account) and records the connection against the
 * given site. Returns the NS values to show the customer.
 */
export async function startDomainConnection(
  userId: string,
  domainName: string,
  siteId: string,
): Promise<StartConnectionResult> {
  const domain = domainName.toLowerCase().trim();

  const site = await prisma.site.findFirst({ where: { id: siteId, userId } });
  if (!site) {
    throw new DomainConnectError('سایت یافت نشد');
  }

  let arvanDomain: arvan.ArvanDomain;
  try {
    const existing = await arvan.getDomain(domain);
    arvanDomain = existing.data;
  } catch (err) {
    if (err instanceof arvan.ArvanCloudApiError && err.status === 404) {
      const created = await arvan.createCdnDomain(domain, {
        domainType: 'full',
        planLevel: 0,
      });
      arvanDomain = created.data;
    } else {
      throw err;
    }
  }

  const row = await prisma.domain.upsert({
    where: { domain },
    create: {
      userId,
      domain,
      registrar: 'OTHER',
      status: 'ACTIVE',
      siteId,
      cdnStatus: 'CDN_REGISTERED',
      arvanDomainId: arvanDomain.id,
      nsRecords: arvanDomain.ns_keys,
      currentNs: arvanDomain.current_ns,
      dnsCloud: arvanDomain.dns_cloud,
      cdnCheckedAt: new Date(),
    },
    update: {
      siteId,
      cdnStatus: 'CDN_REGISTERED',
      arvanDomainId: arvanDomain.id,
      nsRecords: arvanDomain.ns_keys,
      currentNs: arvanDomain.current_ns,
      dnsCloud: arvanDomain.dns_cloud,
      cdnCheckedAt: new Date(),
      cdnFailureReason: null,
    },
  });

  return {
    domain: row.domain,
    nsRecords: arvanDomain.ns_keys,
    arvanDomainId: arvanDomain.id,
  };
}

// ─── Polling / automatic progression ───────────────────────────────────────

/**
 * Advances one domain connection by (at most) one state-machine step, based
 * on its current cdnStatus and what ArvanCloud reports right now. Meant to be
 * called repeatedly (customer-triggered poll, or the background poller).
 */
export async function pollDomainConnection(domainRow: Domain): Promise<Domain> {
  try {
    switch (domainRow.cdnStatus) {
      case 'CDN_REGISTERED':
        return await checkCdnActivation(domainRow);
      case 'CDN_ACTIVE':
        return await configureOrigin(domainRow);
      case 'ORIGIN_CONFIGURED':
        return await goLive(domainRow);
      default:
        return domainRow;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return prisma.domain.update({
      where: { id: domainRow.id },
      data: { cdnStatus: 'FAILED', cdnFailureReason: message, cdnCheckedAt: new Date() },
    });
  }
}

async function checkCdnActivation(domainRow: Domain): Promise<Domain> {
  const { data } = await arvan.checkNsKeys(domainRow.domain);
  const updateBase = { cdnCheckedAt: new Date(), currentNs: data.ns_domain ?? undefined };

  if (!data.ns_status) {
    return prisma.domain.update({ where: { id: domainRow.id }, data: updateBase });
  }

  return prisma.domain.update({
    where: { id: domainRow.id },
    data: { ...updateBase, cdnStatus: 'CDN_ACTIVE' },
  });
}

/** Steps 1-4 of "what happens automatically" — origin IP, DDoS, cache, SSL mode. */
async function configureOrigin(domainRow: Domain): Promise<Domain> {
  const domain = domainRow.domain;
  const records = await arvan.listDnsRecords(domain);
  const apex = records.data.find((r) => r.type === 'a' && r.name === '@');

  if (apex) {
    await arvan.updateDnsRecord(domain, apex.id, {
      type: 'a',
      name: '@',
      value: [{ ip: ORIGIN_IP }],
      ttl: apex.ttl,
      cloud: true,
    });
  } else {
    await arvan.createDnsRecord(domain, {
      type: 'a',
      name: '@',
      value: [{ ip: ORIGIN_IP }],
      ttl: 120,
      cloud: true,
    });
  }

  await arvan.updateDdosSettings(domain, { protection_mode: 'off' });
  await arvan.updateCaching(domain, { cache_status: 'query_string', cache_browser: '0s' });
  await arvan.updateSsl(domain, { certificate_mode: 'managed', https_redirect: true });

  return prisma.domain.update({
    where: { id: domainRow.id },
    data: { cdnStatus: 'ORIGIN_CONFIGURED', dnsCloud: true, cdnCheckedAt: new Date() },
  });
}

/** Step 6 — bind the aaPanel vhost/SSL for the custom domain onto the existing site. */
async function goLive(domainRow: Domain): Promise<Domain> {
  if (!domainRow.siteId) {
    throw new DomainConnectError('این دامنه به هیچ سایتی متصل نشده است');
  }
  const site = await prisma.site.findUnique({ where: { id: domainRow.siteId } });
  if (!site) {
    throw new DomainConnectError('سایت متصل به این دامنه دیگر وجود ندارد');
  }

  const result = await bindDomainToSite(site.serverId ?? 'dev-server', site.aaPanelSiteId, domainRow.domain, {
    setPrimary: true,
  });
  if (!result.success) {
    throw new DomainConnectError(result.error ?? 'اتصال دامنه به سایت ناموفق بود');
  }

  await prisma.site.update({
    where: { id: site.id },
    data: {
      domain: domainRow.domain,
      sslEnabled: result.sslApplied,
    },
  });

  return prisma.domain.update({
    where: { id: domainRow.id },
    data: { cdnStatus: 'LIVE', migratedAt: new Date(), cdnCheckedAt: new Date() },
  });
}

// ─── aaPanel: bind an additional domain to an existing site ───────────────

export interface BindDomainResult {
  success: boolean;
  sslApplied: boolean;
  error?: string;
}

/**
 * Calls the `bind-domain` command added to wp_helper.py on the aaPanel host —
 * the equivalent of `create-site`/`apply-ssl` in site-provision.ts, but for
 * pointing an EXISTING WordPress site at an additional domain instead of
 * creating a new site.
 */
export async function bindDomainToSite(
  serverId: string,
  aaPanelSiteId: string,
  newDomain: string,
  opts: { setPrimary?: boolean } = {},
): Promise<BindDomainResult> {
  const serverConfig = await getServerConfig(serverId);
  if (!serverConfig.privateKeyContent) {
    return { success: false, sslApplied: false, error: 'SSH private key not configured for this server' };
  }
  const sshConfig = {
    host: serverConfig.host,
    port: serverConfig.port,
    username: serverConfig.username,
    privateKey: serverConfig.privateKeyContent,
  };
  const payload = JSON.stringify({
    s_id: Number(aaPanelSiteId),
    new_domain: newDomain,
    set_primary: !!opts.setPrimary,
  });
  const escapedPayload = payload.replace(/'/g, `'\\''`);
  const command = `sudo btpython ${WP_HELPER_SCRIPT} bind-domain '${escapedPayload}'`;

  const result = await executeSSHCommand(sshConfig, command, { timeout: 120_000, retries: 1 });
  const parsed = extractJson(result.stdout) as {
    status: boolean;
    msg?: string;
    ssl_applied?: boolean;
  };

  if (!parsed.status) {
    return { success: false, sslApplied: false, error: parsed.msg ?? 'Unknown error' };
  }
  return { success: true, sslApplied: !!parsed.ssl_applied };
}
