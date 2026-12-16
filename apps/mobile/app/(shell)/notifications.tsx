import React, { useCallback, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Card, EmptyState, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../../src/shell/auth-context'
import { useCachedResource } from '../../src/offline/use-cached-resource'
import { createRoshdanehClient } from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../src/shell/api'

const client = createRoshdanehClient({ baseUrl: apiBaseUrl })

export default function NotificationsScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { t } = useI18n()
  const { activeTenantId, withFreshToken } = useAuth()
  const [marking, setMarking] = useState(false)

  const fetcher = useCallback(
    () => withFreshToken((token) => client.getNotifications({ accessToken: token, tenantId: activeTenantId })),
    [activeTenantId, withFreshToken],
  )
  const { data, loading, error, refresh } = useCachedResource('notifications', fetcher, true)

  const notifications = data?.notifications ?? []

  async function markAll() {
    setMarking(true)
    try {
      await withFreshToken((token) => client.markNotificationsRead({ accessToken: token, tenantId: activeTenantId }))
      await refresh()
    } finally {
      setMarking(false)
    }
  }

  return (
    <Screen title={t('notifications.title')} subtitle={t('notifications.subtitle', { count: data?.unreadCount ?? 0 })}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: theme.space.sm }}>
          <Button title={t('notifications.preferences')} variant="ghost" onPress={() => router.push('/notification-preferences')} />
          <Button title={t('notifications.markAll')} variant="secondary" onPress={() => void markAll()} loading={marking} />
        </View>
        {notifications.length === 0 ? (
          <EmptyState title={t('notifications.empty')} />
        ) : (
          notifications.map((n) => (
            <Card key={n.id} style={{ gap: theme.space.xs, opacity: n.isRead ? 0.7 : 1 }}>
              {n.title ? <AppText variant="subtitle">{n.title}</AppText> : null}
              {n.snippet ? <AppText variant="body">{n.snippet}</AppText> : null}
              <AppText variant="caption" tone="muted">{new Date(n.createdAt).toLocaleString('fa-IR')}</AppText>
            </Card>
          ))
        )}
        {error ? <AppText variant="caption" tone="danger">{error}</AppText> : null}
        {loading ? <AppText variant="caption" tone="muted">{t('common.loading')}</AppText> : null}
      </ScrollView>
    </Screen>
  )
}
