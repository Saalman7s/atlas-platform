import { NextRequest } from 'next/server';
import { resolveAuthContext, AuthContext } from '@/lib/authz';
import { prisma } from '@/lib/prisma';
import path from 'path';

export interface PathAuthorizationParams {
  targetPath: string;
  baseDir: string | null | undefined;
  serverId: string;
  operation: 'read' | 'write' | 'delete';
}

/**
 * دریافت اطلاعات کاربر احراز هویت شده
 */
export async function getFileManagerAuthContext(
  request: NextRequest
): Promise<AuthContext | null> {
  return await resolveAuthContext(request);
}

/**
 * بررسی دسترسی کاربر به مسیر مشخص شده
 */
export async function checkPathAuthorization(
  context: AuthContext,
  params: PathAuthorizationParams
): Promise<{ authorized: boolean; reason?: string }> {
  
  // ادمین‌ها دسترسی کامل دارند
  if (context.isAdmin) {
    return { authorized: true };
  }

  // اگر baseDir مشخص نشده، کاربر عادی نمی‌تواند به روت سرور دسترسی داشته باشد
  if (!params.baseDir) {
    return {
      authorized: false,
      reason: 'Non-admin users cannot access server root'
    };
  }

  // اگر targetPath فقط "/" است، از baseDir استفاده کن
  let targetPath = params.targetPath;
  if (targetPath === '/') {
    targetPath = params.baseDir;
  }

  // استخراج aaPanelSiteName از baseDir
  // فرمت: /www/wwwroot/{aaPanelSiteName}
  const baseDirNormalized = path.posix.normalize(params.baseDir);
  const siteNameMatch = baseDirNormalized.match(/^\/www\/wwwroot\/([^/]+)/);
  
  if (!siteNameMatch) {
    return {
      authorized: false,
      reason: 'Invalid baseDir format'
    };
  }

  const aaPanelSiteName = siteNameMatch[1];

  // بررسی اینکه سایت متعلق به کاربر فعلی است
  const site = await prisma.site.findFirst({
    where: {
      aaPanelSiteName,
      // serverId: params.serverId, بعدا که اومد، فعال می کنیم
      userId: context.id
    }
  });

  if (!site) {
    return {
      authorized: false,
      reason: 'Site does not belong to current user'
    };
  }

  // بررسی اینکه targetPath داخل baseDir قرار دارد
  const targetNormalized = path.posix.normalize(targetPath);
  const baseDirWithSlash = baseDirNormalized.endsWith('/')
    ? baseDirNormalized
    : baseDirNormalized + '/';

  if (!targetNormalized.startsWith(baseDirWithSlash) && targetNormalized !== baseDirNormalized) {
    return {
      authorized: false,
      reason: `Invalid path "${params.targetPath}": path is outside the allowed base directory "${params.baseDir}"`
    };
  }

  return { authorized: true };
}

/**
 * بررسی دسترسی برای عملیات‌هایی که دو مسیر دارند (copy, move)
 */
export async function checkDualPathAuthorization(
  context: AuthContext,
  sourcePath: string,
  destPath: string,
  baseDir: string | null,
  serverId: string
): Promise<{ authorized: boolean; reason?: string }> {
  
  // بررسی مسیر مبدا
  const sourceCheck = await checkPathAuthorization(context, {
    targetPath: sourcePath,
    baseDir,
    serverId,
    operation: 'read'
  });

  if (!sourceCheck.authorized) {
    return {
      authorized: false,
      reason: `Source path unauthorized: ${sourceCheck.reason}`
    };
  }

  // بررسی مسیر مقصد
  const destCheck = await checkPathAuthorization(context, {
    targetPath: destPath,
    baseDir,
    serverId,
    operation: 'write'
  });

  if (!destCheck.authorized) {
    return {
      authorized: false,
      reason: `Destination path unauthorized: ${destCheck.reason}`
    };
  }

  return { authorized: true };
}
