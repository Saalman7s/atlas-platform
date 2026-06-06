// SMS Configuration for Payroll App
import { smsConfigManager } from '@atlas/sms'

/**
 * Initialize SMS configuration for Payroll
 * Call this once at app startup
 */
export function initPayrollSMSConfig() {
  // Register Payroll app configuration
  smsConfigManager.registerApp({
    appName: 'payroll',
    // Default config (non-tenant mode)
    defaultConfig: {
      apiKey: process.env.PAYROLL_SMS_API_KEY || '',
      apiUrl: process.env.PAYROLL_SMS_API_URL,
      lineNumber: process.env.PAYROLL_SMS_LINE_NUMBER,
      templateId: process.env.PAYROLL_SMS_TEMPLATE_ID,
      devMode: process.env.PAYROLL_SMS_DEV_MODE !== 'false',
    },
    // Optional: Tenant configs for multi-tenant support
    tenants: parseTenantsFromEnv(),
  })
}

/**
 * Parse tenant SMS configs from environment variables
 * Format: PAYROLL_TENANT_SMS_<TENANT_ID>=apiKey:lineNumber:template1Id,template2Id|templateName1,templateName2
 */
function parseTenantsFromEnv() {
  const tenants = []
  
  // Check for tenant configs in environment
  const tenantConfigPattern = /^PAYROLL_TENANT_SMS_(.+)$/
  
  for (const [key, value] of Object.entries(process.env)) {
    const match = key.match(tenantConfigPattern)
    if (match && value) {
      const tenantId = match[1]
      
      try {
        const config = parseTenantConfig(tenantId, value)
        if (config) {
          tenants.push(config)
        }
      } catch (error) {
        console.error(`[Payroll SMS Config] Failed to parse tenant config for ${tenantId}:`, error)
      }
    }
  }
  
  return tenants.length > 0 ? tenants : undefined
}

/**
 * Parse single tenant config string
 * Format: apiKey:lineNumber:templateId1,templateId2|templateName1,templateName2
 * Example: abc123:30001234:100000,100001|otp,notification
 */
function parseTenantConfig(tenantId: string, configString: string) {
  const parts = configString.split(':')
  if (parts.length < 3) {
    return null
  }

  const [apiKey, lineNumber, templatesStr] = parts
  const [templateIds, templateNames] = templatesStr.split('|')
  
  const templateIdArray = templateIds.split(',').map(id => parseInt(id.trim()))
  const templateNameArray = templateNames ? templateNames.split(',').map(n => n.trim()) : []

  // Build templates array
  const templates = templateIdArray.map((id, index) => ({
    id: `template_${index + 1}`,
    templateId: id,
    name: templateNameArray[index] || `template_${index + 1}`,
  }))

  return {
    tenantId,
    apiKey,
    lineNumber: lineNumber || undefined,
    templates,
    isActive: true,
  }
}

// Auto-initialize on import (for Next.js)
if (typeof window === 'undefined') {
  initPayrollSMSConfig()
}
