import React from 'react'
import { Redirect, Tabs } from 'expo-router'
import { useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../../src/shell/auth-context'

export default function ShellLayout() {
  const theme = useTheme()
  const { t } = useI18n()
  const { status } = useAuth()
  if (status === 'signedOut') return <Redirect href="/" />

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.color.primary,
        tabBarInactiveTintColor: theme.color.textMuted,
        tabBarStyle: {
          backgroundColor: theme.color.surface,
          borderTopColor: theme.color.border,
        },
        tabBarLabelStyle: { fontFamily: theme.font.medium, fontSize: 12 },
        sceneStyle: { backgroundColor: theme.color.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="attendance" options={{ title: t('tabs.attendance') }} />
      <Tabs.Screen name="clubs" options={{ title: t('tabs.clubs') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
      <Tabs.Screen name="notifications" options={{ title: t('tabs.notifications') }} />
      <Tabs.Screen name="club/[id]" options={{ href: null }} />
      <Tabs.Screen name="notification-preferences" options={{ href: null }} />
    </Tabs>
  )
}
