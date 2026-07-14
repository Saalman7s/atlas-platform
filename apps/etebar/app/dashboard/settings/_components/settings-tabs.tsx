'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { GeneralSettingsForm } from './general-settings-form'
import { CreditSettingsForm } from './credit-settings-form'
import { NotificationSettingsForm } from './notification-settings-form'
import { UiSettingsForm } from './ui-settings-form'
import { OrganizationalUnitsForm } from './organizational-units-form'
import { PersonnelTools } from './personnel-tools'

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
  return (
    <Tabs defaultValue="general" className="space-y-5">
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="general">عمومی</TabsTrigger>
        <TabsTrigger value="credit">اعتبارات و اقساط</TabsTrigger>
        <TabsTrigger value="org-units">واحدهای سازمانی</TabsTrigger>
        <TabsTrigger value="notification">اعلان‌ها</TabsTrigger>
        <TabsTrigger value="ui">ظاهر</TabsTrigger>
        <TabsTrigger value="tools">ابزارها</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <GeneralSettingsForm items={groups.general ?? []} />
      </TabsContent>
      <TabsContent value="credit">
        <CreditSettingsForm items={groups.credit ?? []} />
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
      <TabsContent value="tools">
        <PersonnelTools />
      </TabsContent>
    </Tabs>
  )
}
