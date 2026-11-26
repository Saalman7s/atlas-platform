'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { SETTINGS_GROUPS } from '@/lib/constants/settings'
import { GeneralSettingsForm } from './general-settings-form'
import { CreditSettingsForm } from './credit-settings-form'
import { CreditModuleForm } from './credit-module-form'
import { NotificationSettingsForm } from './notification-settings-form'
import { UiSettingsForm } from './ui-settings-form'
import { OrganizationalUnitsForm } from './organizational-units-form'
import { PersonnelTools } from './personnel-tools'
import { IdentitySettingsForm } from './identity-settings-form'
import { EnrollmentDeadlineForm } from './enrollment-deadline-form'
import { RegistrationSettingsForm } from './registration-settings-form'
import { SmsSettingsForm } from './sms-settings-form'

interface SettingItem {
  key: string
  value: string
  label: string
}

export function SettingsTabs({
  groups,
}: {
  groups: Record<string, SettingItem[]>
}) {
  const { t } = useTranslation()
  return (
    <Tabs defaultValue="general" className="space-y-5">
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="general">عمومی</TabsTrigger>
        <TabsTrigger value="credit">اعتبارات و اقساط</TabsTrigger>
        <TabsTrigger value="credit-module" data-testid="settings-tab-credit-module">{SETTINGS_GROUPS.creditModule}</TabsTrigger>
        <TabsTrigger value="org-units">واحدهای سازمانی</TabsTrigger>
        <TabsTrigger value="notification">اعلان‌ها</TabsTrigger>
        <TabsTrigger value="ui">ظاهر</TabsTrigger>
        <TabsTrigger value="identity" data-testid="settings-tab-identity">{t('identity.settings.title')}</TabsTrigger>
        <TabsTrigger value="sms" data-testid="settings-tab-sms">پیامک</TabsTrigger>
        <TabsTrigger value="shares" data-testid="settings-tab-shares">{SETTINGS_GROUPS.shares}</TabsTrigger>
        <TabsTrigger value="enrollment" data-testid="settings-tab-enrollment">{SETTINGS_GROUPS.enrollment}</TabsTrigger>
        <TabsTrigger value="registration" data-testid="settings-tab-registration">{SETTINGS_GROUPS.registration}</TabsTrigger>
        <TabsTrigger value="tools">ابزارها</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <GeneralSettingsForm items={groups.general ?? []} />
      </TabsContent>
      <TabsContent value="credit">
        <CreditSettingsForm items={groups.credit ?? []} />
      </TabsContent>
      <TabsContent value="credit-module">
        <CreditModuleForm items={groups.creditModule ?? []} />
      </TabsContent>
      <TabsContent value="org-units">
        <OrganizationalUnitsForm />
      </TabsContent>
      <TabsContent value="notification">
        <NotificationSettingsForm items={groups.notification ?? []} />
      </TabsContent>
      <TabsContent value="ui">
        <UiSettingsForm items={groups.ui ?? []} />
      </TabsContent>
      <TabsContent value="identity">
        <IdentitySettingsForm items={groups.identity ?? []} />
      </TabsContent>
      <TabsContent value="sms">
        <SmsSettingsForm />
      </TabsContent>
      <TabsContent value="shares">
        <CreditSettingsForm
          items={groups.shares ?? []}
          title={SETTINGS_GROUPS.shares}
          description="پارامترهای مربوط به خرید و صدور سهام تعاونی را تنظیم کنید."
        />
      </TabsContent>
      <TabsContent value="enrollment">
        <EnrollmentDeadlineForm items={groups.enrollment ?? []} />
      </TabsContent>
      <TabsContent value="registration">
        <RegistrationSettingsForm items={groups.registration ?? []} />
      </TabsContent>
      <TabsContent value="tools">
        <PersonnelTools />
      </TabsContent>
    </Tabs>
  )
}
