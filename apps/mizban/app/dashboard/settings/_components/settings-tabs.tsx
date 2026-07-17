// Source: apps/etebar/app/dashboard/settings/_components/settings-tabs.tsx
'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { SettingsForm } from './settings-form'
import { SmsSettingsForm } from './sms-settings-form'
import { SurveyTopicsManager } from './survey-topics-manager'

export function SettingsTabs() {
  return (
    <Tabs defaultValue="general" className="space-y-5">
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="general">پایه</TabsTrigger>
        <TabsTrigger value="sms">پیامک</TabsTrigger>
        <TabsTrigger value="survey">نظرسنجی</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <SettingsForm />
      </TabsContent>
      <TabsContent value="sms">
        <SmsSettingsForm />
      </TabsContent>
      <TabsContent value="survey">
        <SurveyTopicsManager />
      </TabsContent>
    </Tabs>
  )
}
