// SMS Helper Functions
// Convenient functions for common use cases

import { createSMSProvider } from './factory'
import { smsConfigManager } from './config-manager'
import type { SMSProvider, SMSResponse, OTPParams, BulkSMSParams } from './types'

/**
 * Create SMS provider for app (non-tenant)
 */
export function createAppSMSProvider(appName: string): SMSProvider | null {
  const config = smsConfigManager.getAppConfig(appName)
  if (!config) {
    console.warn(`[SMS] No config found for app: ${appName}`)
    return null
  }

  return createSMSProvider(config.provider ?? 'sms-ir', config)
}

/**
 * Create SMS provider for specific tenant
 */
export function createTenantSMSProvider(appName: string, tenantId: string): SMSProvider | null {
  const config = smsConfigManager.getTenantConfig(appName, tenantId)
  if (!config) {
    console.warn(`[SMS] No config found for tenant: ${tenantId} in app: ${appName}`)
    return null
  }

  return createSMSProvider(config.provider ?? 'sms-ir', config)
}

/**
 * Send OTP for app
 */
export async function sendAppOTP(
  appName: string, 
  params: OTPParams
): Promise<SMSResponse> {
  const provider = createAppSMSProvider(appName)
  if (!provider) {
    return {
      success: false,
      error: `SMS not configured for app: ${appName}`
    }
  }

  return provider.sendOTP(params)
}

/**
 * Send OTP for tenant
 */
export async function sendTenantOTP(
  appName: string,
  tenantId: string,
  params: OTPParams
): Promise<SMSResponse> {
  const provider = createTenantSMSProvider(appName, tenantId)
  if (!provider) {
    return {
      success: false,
      error: `SMS not configured for tenant: ${tenantId}`
    }
  }

  return provider.sendOTP(params)
}

/**
 * Send OTP with custom template for tenant
 */
export async function sendTenantOTPWithTemplate(
  appName: string,
  tenantId: string,
  templateName: string,
  params: OTPParams
): Promise<SMSResponse> {
  const config = smsConfigManager.getTenantConfig(appName, tenantId)
  if (!config) {
    return {
      success: false,
      error: `SMS not configured for tenant: ${tenantId}`
    }
  }

  const templateId = smsConfigManager.getTenantTemplate(appName, tenantId, templateName)
  if (!templateId) {
    return {
      success: false,
      error: `Template not found: ${templateName}`
    }
  }

  // Create provider with custom template
  const provider = createSMSProvider(config.provider ?? 'sms-ir', {
    ...config,
    templateId: templateId.toString()
  })

  return provider.sendOTP(params)
}

/**
 * Send bulk SMS for app
 */
export async function sendAppBulk(
  appName: string,
  params: BulkSMSParams
): Promise<SMSResponse> {
  const provider = createAppSMSProvider(appName)
  if (!provider) {
    return {
      success: false,
      error: `SMS not configured for app: ${appName}`
    }
  }

  return provider.sendBulk(params)
}

/**
 * Send bulk SMS for tenant
 */
export async function sendTenantBulk(
  appName: string,
  tenantId: string,
  params: BulkSMSParams
): Promise<SMSResponse> {
  const provider = createTenantSMSProvider(appName, tenantId)
  if (!provider) {
    return {
      success: false,
      error: `SMS not configured for tenant: ${tenantId}`
    }
  }

  return provider.sendBulk(params)
}
