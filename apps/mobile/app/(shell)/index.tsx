import React from 'react'
import { Pressable, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Card, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../../src/shell/auth-context'
import { useOffline } from '../../src/offline/offline-context'

export default function HomeScreen() {
  const theme = useTheme()
  const { t } = useI18n()
  const router = useRouter()
  const { user, tenants, activeTenantId, switchTenant } = useAuth()
  const { online, syncing, pendingCount, failedItems, lastSyncAt, sync, retryFailed, removeFailed } = useOffline()

  return (
    <Screen title={t('home.greeting', { name: user?.name ?? '' })} subtitle={t('home.subtitle')}>
      <Card style={{ gap: theme.space.md }}>
        <AppText variant="subtitle">{t('home.tenantTitle')}</AppText>
        <AppText variant="caption" tone="muted">
          {t('home.tenantHint')}
        </AppText>
        {tenants.length === 0 ? (
          <AppText variant="body" tone="muted">
            {t('home.noTenant')}
          </AppText>
        ) : (
          <View style={{ gap: theme.space.sm }}>
            {tenants.map((tenant) => {
              const active = tenant.id === activeTenantId
              return (
                <Pressable
                  key={tenant.id}
                  onPress={() => void switchTenant(tenant.id)}
                  style={{
                    borderWidth: 1,
                    borderRadius: theme.radius.md,
                    borderColor: active ? theme.color.primary : theme.color.border,
                    backgroundColor: active ? theme.color.surfaceAlt : 'transparent',
                    padding: theme.space.md,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <AppText variant="body">{tenant.name}</AppText>
                  <AppText variant="caption" tone={active ? 'primary' : 'muted'}>
                    {tenant.role}
                  </AppText>
                </Pressable>
              )
            })}
          </View>
        )}
      </Card>
      <Card style={{ gap: theme.space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText variant="subtitle">{t('offline.cardTitle')}</AppText>
          <AppText variant="caption" tone={online ? 'primary' : 'muted'}>
            {online ? t('offline.online') : t('offline.offline')}
          </AppText>
        </View>
        <AppText variant="caption" tone="muted">
          {syncing ? t('offline.syncing') : t('offline.pending', { count: pendingCount })}
        </AppText>
        {lastSyncAt ? (
          <AppText variant="caption" tone="muted">
            {t('offline.lastSync', { time: new Date(lastSyncAt).toLocaleString('fa-IR') })}
          </AppText>
        ) : null}
        {failedItems.length > 0 ? (
          <View style={{ gap: theme.space.sm }}>
            <AppText variant="caption" tone="danger">{t('offline.failedTitle')}</AppText>
            {failedItems.map((item) => (
              <View key={item.id} style={{ gap: theme.space.xs, borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.md, padding: theme.space.sm }}>
                <AppText variant="caption">{item.error ?? t('offline.failedUnknown')}</AppText>
                <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
                  <Pressable onPress={() => void retryFailed(item.id)}>
                    <AppText variant="caption" tone="primary">{t('offline.retry')}</AppText>
                  </Pressable>
                  <Pressable onPress={() => void removeFailed(item.id)}>
                    <AppText variant="caption" tone="muted">{t('offline.remove')}</AppText>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}
        <Button title={t('offline.sync')} variant="secondary" onPress={() => void sync()} loading={syncing} />
      </Card>
      <View style={{ gap: theme.space.md }}>
        <Button title={t('home.openWeb')} onPress={() => router.push({ pathname: '/web', params: { next: '/dashboard' } })} />
        <Button
          title={t('home.openClubsWeb')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/web', params: { next: '/dashboard/clubs' } })}
        />
      </View>
    </Screen>
  )
}
