// SMS Configuration Manager
// Supports multi-tenant and multiple templates

import type { SMSConfig } from './types'

export interface SMSTemplate {
  id: string
  templateId: number
  name: string
  description?: string
}

export interface TenantSMSConfig {
  tenantId: string
  tenantName?: string
  apiKey: string
  apiUrl?: string
  lineNumber?: string
  templates: SMSTemplate[]
  isActive: boolean
  /** Which provider this tenant uses. Defaults to 'sms-ir' when omitted. */
  provider?: SMSConfig['provider']
}

export interface AppSMSConfig {
  appName: string
  defaultConfig?: SMSConfig
  tenants?: TenantSMSConfig[]
}

export class SMSConfigManager {
  private configs: Map<string, AppSMSConfig> = new Map()

  /**
   * Register application SMS configuration
   */
  registerApp(config: AppSMSConfig): void {
    this.configs.set(config.appName, config)
  }

  /**
   * Get SMS config for a specific app
   */
  getAppConfig(appName: string): SMSConfig | null {
    const appConfig = this.configs.get(appName)
    if (!appConfig?.defaultConfig) {
      return null
    }
    return appConfig.defaultConfig
  }

  /**
   * Get SMS config for a specific tenant
   */
  getTenantConfig(appName: string, tenantId: string): SMSConfig | null {
    const appConfig = this.configs.get(appName)
    if (!appConfig?.tenants) {
      return null
    }

    const tenant = appConfig.tenants.find(t => t.tenantId === tenantId && t.isActive)
    if (!tenant) {
      return null
    }

    return {
      apiKey: tenant.apiKey,
      apiUrl: tenant.apiUrl,
      lineNumber: tenant.lineNumber,
      provider: tenant.provider,
      // Use first template as default
      templateId: tenant.templates[0]?.templateId.toString(),
    }
  }

  /**
   * Get specific template for a tenant
   */
  getTenantTemplate(appName: string, tenantId: string, templateName: string): number | null {
    const appConfig = this.configs.get(appName)
    if (!appConfig?.tenants) {
      return null
    }

    const tenant = appConfig.tenants.find(t => t.tenantId === tenantId && t.isActive)
    if (!tenant) {
      return null
    }

    const template = tenant.templates.find(t => t.name === templateName || t.id === templateName)
    return template?.templateId || null
  }

  /**
   * List all templates for a tenant
   */
  getTenantTemplates(appName: string, tenantId: string): SMSTemplate[] {
    const appConfig = this.configs.get(appName)
    if (!appConfig?.tenants) {
      return []
    }

    const tenant = appConfig.tenants.find(t => t.tenantId === tenantId && t.isActive)
    return tenant?.templates || []
  }

  /**
   * Check if tenant has SMS configured
   */
  hasTenantConfig(appName: string, tenantId: string): boolean {
    return this.getTenantConfig(appName, tenantId) !== null
  }

  /**
   * List all registered apps
   */
  getRegisteredApps(): string[] {
    return Array.from(this.configs.keys())
  }

  /**
   * List all tenants for an app
   */
  getAppTenants(appName: string): TenantSMSConfig[] {
    const appConfig = this.configs.get(appName)
    return appConfig?.tenants || []
  }
}

// Singleton instance
export const smsConfigManager = new SMSConfigManager()
